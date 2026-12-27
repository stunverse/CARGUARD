// =====================================================================
// CarGuard AI — Quote (devis) checker
// Reads a photographed/PDF garage quote (Gemini vision), extracts the line
// items, compares to fair prices for the vehicle, and flags overcharges.
// =====================================================================

import { isMediaConfigured, runStructuredMedia } from "@/lib/ai/client";
import type { EstimateInput } from "@/lib/repair/pricing";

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
  const rate =
    input.garageType === "concession" ? "80-100" : input.garageType === "centre_auto" ? "55-70" : "55-80";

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
        "You are CarGuard, protecting a car owner in France from garage over-charging. Read the repair QUOTE carefully, line by line. Compare each line to fair market prices FOR THIS VEHICLE. Be fair but firm: flag only genuine over-charges, useless parts, or phantom work. Output STRICT JSON only.",
      userText: `Vehicle: ${[input.year, input.make, input.model].filter(Boolean).join(" ")}. Typical labour rate in this area: ${rate} €/h.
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
