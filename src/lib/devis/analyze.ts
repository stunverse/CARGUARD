// =====================================================================
// CarGuard AI — Quote (devis) checker
// Reads a photographed/PDF garage quote (Gemini vision), extracts the line
// items, compares to fair prices for the vehicle, and flags overcharges.
// =====================================================================

import { isMediaConfigured, runStructuredMedia, MEDIA_DEEP_MODEL } from "@/lib/ai/client";
import type { EstimateInput } from "@/lib/repair/pricing";
import { localeCurrency, type Locale } from "@/lib/i18n";

// Strict response schema — Gemini enforces it, so the line items always come
// back well-typed (no missing keys / bad enums to salvage from OCR'd quotes).
const QUOTE_SCHEMA: Record<string, unknown> = {
  type: "OBJECT",
  properties: {
    total_quoted: { type: "NUMBER" },
    total_fair_low: { type: "NUMBER" },
    total_fair_high: { type: "NUMBER" },
    verdict: { type: "STRING", enum: ["fair", "overpriced", "abusive"] },
    summary: { type: "STRING" },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          label: { type: "STRING" },
          type: { type: "STRING", enum: ["piece", "main_oeuvre", "autre"] },
          quoted: { type: "NUMBER" },
          fair_low: { type: "NUMBER" },
          fair_high: { type: "NUMBER" },
          verdict: { type: "STRING", enum: ["ok", "eleve", "abusif"] },
          comment: { type: "STRING" },
        },
        required: ["label", "type", "quoted", "verdict"],
      },
    },
    to_contest: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["total_quoted", "total_fair_low", "total_fair_high", "verdict", "summary", "items", "to_contest"],
};

export type LineVerdict = "ok" | "eleve" | "abusif";
export type QuoteVerdict = "fair" | "overpriced" | "abusive";

export interface QuoteLine {
  label: string;
  type: "piece" | "main_oeuvre" | "autre";
  quoted: number;
  fairLow: number | null;
  fairHigh: number | null;
  verdict: LineVerdict;
  comment: string | null;
}

export interface QuoteAnalysis {
  totalQuoted: number;
  totalFairLow: number;
  totalFairHigh: number;
  verdict: QuoteVerdict;
  summary: string;
  items: QuoteLine[];
  toContest: string[];
  disclaimer: string;
}

const DISCLAIMER = {
  fr: "Analyse indicative pour t'aider à négocier, basée sur la lecture du devis et des prix de marché. Ce n'est pas un avis d'expert automobile.",
  en: "Indicative analysis to help you negotiate, based on reading the quote and market prices. Not an expert appraisal.",
};

const toLineVerdict = (v: string): LineVerdict =>
  /abusif|abusive|rip/i.test(v) ? "abusif" : /elev|high|over|cher/i.test(v) ? "eleve" : "ok";
const toQuoteVerdict = (v: string): QuoteVerdict =>
  /abusive|abusif/i.test(v) ? "abusive" : /over|elev|cher/i.test(v) ? "overpriced" : "fair";
const num = (x: unknown) => (typeof x === "number" ? x : Number(x) || 0);

export async function analyzeQuote(params: {
  base64: string;
  mimeType: string;
  input: EstimateInput;
}): Promise<QuoteAnalysis | null> {
  const { base64, mimeType, input } = params;
  if (!isMediaConfigured() || !base64) return null;
  const locale = input.locale ?? "fr";
  const fr = locale === "fr";
  const currency = localeCurrency(locale as Locale) === "EUR" ? "EUR" : "USD";
  const market = currency === "EUR" ? "France / Western Europe" : "the United States";
  const unit = currency === "EUR" ? "€/h" : "$/h";
  const RATE_HINT: Record<"EUR" | "USD", { concession: string; centre_auto: string; independant: string }> = {
    EUR: { concession: "80-100", centre_auto: "55-70", independant: "55-80" },
    USD: { concession: "110-160", centre_auto: "90-115", independant: "95-135" },
  };
  const g = input.garageType === "concession" ? "concession" : input.garageType === "centre_auto" ? "centre_auto" : "independant";
  const rate = RATE_HINT[currency][g];

  try {
    const data = await runStructuredMedia<{
      total_quoted: number;
      total_fair_low: number;
      total_fair_high: number;
      verdict: string;
      summary: string;
      items: { label: string; type: string; quoted: number; fair_low?: number; fair_high?: number; verdict: string; comment?: string }[];
      to_contest: string[];
    }>({
      system:
        `You are CarGuard, protecting a car owner in ${market} from garage over-charging. All amounts are in ${currency}. Read the repair QUOTE carefully, line by line. Compare each line to fair market prices FOR THIS VEHICLE in this market. Be fair but firm: flag only genuine over-charges, useless parts, or phantom work. Output STRICT JSON only.`,
      userText: `Vehicle: ${[input.year, input.make, input.model].filter(Boolean).join(" ")}. Typical labour rate in this area: ${rate} ${unit}.
Analyse this quote and return JSON exactly (text ${fr ? "in French" : "in English"}):
{
 "total_quoted": number,
 "total_fair_low": number,
 "total_fair_high": number,
 "verdict": "fair|overpriced|abusive",
 "summary": string,
 "items": [{ "label": string, "type": "piece|main_oeuvre|autre", "quoted": number, "fair_low": number, "fair_high": number, "verdict": "ok|eleve|abusif", "comment": string }],
 "to_contest": [string]
}`,
      base64,
      mimeType,
      model: MEDIA_DEEP_MODEL,
      responseSchema: QUOTE_SCHEMA,
      temperature: 0.1,
    });

    return {
      totalQuoted: num(data.total_quoted),
      totalFairLow: num(data.total_fair_low),
      totalFairHigh: num(data.total_fair_high),
      verdict: toQuoteVerdict(data.verdict ?? ""),
      summary: data.summary ?? "",
      items: (data.items ?? []).map((it) => ({
        label: it.label ?? "",
        type: it.type === "piece" || it.type === "main_oeuvre" ? it.type : "autre",
        quoted: num(it.quoted),
        fairLow: it.fair_low != null ? num(it.fair_low) : null,
        fairHigh: it.fair_high != null ? num(it.fair_high) : null,
        verdict: toLineVerdict(it.verdict ?? ""),
        comment: it.comment || null,
      })),
      toContest: Array.isArray(data.to_contest) ? data.to_contest : [],
      disclaimer: DISCLAIMER[locale],
    };
  } catch (err) {
    console.error("analyzeQuote failed:", err);
    return null;
  }
}
