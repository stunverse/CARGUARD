// =====================================================================
// CarGuard AI — Diagnosis engine
//   • symptom → rule-based causes + inline repair prices (instant)
//   • audio / photo → Gemini analysis → causes + price for the top repair
// Output is a single DiagnosisResult shape the UI can render uniformly.
// =====================================================================

import {
  findSymptom,
  type CauseSeverity,
  type Likelihood,
  type Urgency,
} from "./symptoms";
import {
  estimateRepair,
  estimateRepairAI,
  type EstimateInput,
  type RepairEstimate,
} from "@/lib/repair/pricing";
import { isMediaConfigured, runStructuredMedia, MEDIA_DEEP_MODEL } from "@/lib/ai/client";
import { describeAudioFeatures, type AudioFeatures } from "@/lib/audio/features";

// Strict response schema (Gemini enforces it server-side). Uppercase type names
// are the Schema-proto form the API expects.
const DIAGNOSIS_SCHEMA: Record<string, unknown> = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    causes: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          label: { type: "STRING" },
          likelihood: { type: "STRING", enum: ["high", "medium", "low"] },
          severity: { type: "STRING", enum: ["low", "moderate", "high", "critical"] },
          urgency: { type: "STRING", enum: ["ok", "soon", "stop"] },
          explanation: { type: "STRING" },
        },
        required: ["label", "likelihood", "severity", "urgency", "explanation"],
      },
    },
    suggested_repair: { type: "STRING" },
  },
  required: ["summary", "causes", "suggested_repair"],
};

export interface DiagnosisCause {
  label: string;
  likelihood: Likelihood;
  severity: CauseSeverity;
  urgency: Urgency;
  explanation: string;
  estimate?: RepairEstimate | null;
}

export interface DiagnosisResult {
  summary: string;
  causes: DiagnosisCause[];
  disclaimer: string;
  source: "symptom" | "ai";
}

const DIAG_DISCLAIMER = {
  fr: "Pré-diagnostic indicatif basé sur ce que tu as fourni. Ce n'est pas un diagnostic certifié : fais confirmer par un professionnel avant toute réparation.",
  en: "Indicative pre-diagnosis based on what you provided. Not a certified diagnosis: have a professional confirm before any repair.",
};

// ---- Rule-based symptom path ---------------------------------------
export function diagnoseSymptom(code: string, input: EstimateInput): DiagnosisResult | null {
  const s = findSymptom(code);
  if (!s) return null;
  const locale = input.locale ?? "fr";
  const causes: DiagnosisCause[] = s.causes.map((c) => ({
    label: c.label[locale],
    likelihood: c.likelihood,
    severity: c.severity,
    urgency: c.urgency,
    explanation: c.explanation[locale],
    estimate: c.operationCode ? estimateRepair(c.operationCode, input) : null,
  }));
  const summary =
    locale === "fr"
      ? `Symptôme : « ${s.label.fr} ». Voici les causes les plus probables, de la plus fréquente à la moins fréquente, avec le prix juste pour réparer.`
      : `Symptom: "${s.label.en}". Here are the most likely causes, most to least frequent, with the fair repair price.`;
  return { summary, causes, disclaimer: DIAG_DISCLAIMER[locale], source: "symptom" };
}

// ---- AI media path (audio / photo) ---------------------------------
const toLikelihood = (v: string): Likelihood =>
  /high|élev|fort/i.test(v) ? "high" : /low|faible/i.test(v) ? "low" : "medium";
const toSeverity = (v: string): CauseSeverity =>
  /critical|critique/i.test(v) ? "critical" : /high|élev/i.test(v) ? "high" : /low|faible/i.test(v) ? "low" : "moderate";
const toUrgency = (v: string): Urgency =>
  /stop|arrêt|immédiat/i.test(v) ? "stop" : /ok|normal|aucun/i.test(v) ? "ok" : "soon";

export async function diagnoseMedia(params: {
  base64: string;
  mimeType: string;
  kind: "audio" | "photo";
  input: EstimateInput;
  audioFeatures?: AudioFeatures | null;
}): Promise<DiagnosisResult | null> {
  const { base64, mimeType, kind, input, audioFeatures } = params;
  if (!isMediaConfigured() || !base64) return null;
  const locale = input.locale ?? "fr";
  const fr = locale === "fr";
  // Objective acoustic measurements computed client-side — grounds the model in
  // measurable facts instead of a vague impression.
  const featuresBlock =
    kind === "audio" && audioFeatures
      ? `\n\n${describeAudioFeatures(audioFeatures, fr)}\n${fr
          ? "Appuie-toi sur ces mesures (ex. énergie haute-fréquence élevée + rugosité → cliquetis/roulement ; dominante basse stable → ralenti ; montée en régime → teste sous charge)."
          : "Use these measurements (e.g. high high-band energy + roughness → knock/bearing rattle; stable low dominant → idle; rev present → load-dependent)."}`
      : "";
  try {
    type RawDiagnosis = {
      summary: string;
      causes: { label: string; likelihood: string; severity: string; urgency: string; explanation: string }[];
      suggested_repair: string;
    };
    const runPass = (temperature: number) =>
      runStructuredMedia<RawDiagnosis>({
        system:
          "You are CarGuard, a cautious automotive fault assistant for a car owner in France. Be prudent and non-diagnostic ('possible', 'may suggest'). Base everything ONLY on the provided media. Output STRICT JSON only.",
        userText: `${kind === "audio"
          ? "Listen to this recording of a car (engine sound / noise)."
          : "Look at this photo from a car (dashboard warning light, engine bay, leak or defect)."} Vehicle: ${[input.year, input.make, input.model].filter(Boolean).join(" ")}.
Identify the most likely causes of the problem and the single most likely repair.
Return JSON exactly (labels/explanations ${fr ? "in French" : "in English"}):
{
 "summary": string,
 "causes": [{ "label": string, "likelihood": "high|medium|low", "severity": "low|moderate|high|critical", "urgency": "ok|soon|stop", "explanation": string }],
 "suggested_repair": string
}${featuresBlock}`,
        base64,
        mimeType,
        // High-stakes fault diagnosis → deeper model + schema-enforced output.
        model: MEDIA_DEEP_MODEL,
        responseSchema: DIAGNOSIS_SCHEMA,
        temperature,
      });

    const data = await runPass(0.1);

    const causes: DiagnosisCause[] = (data.causes ?? []).slice(0, 4).map((c) => ({
      label: c.label,
      likelihood: toLikelihood(c.likelihood ?? ""),
      severity: toSeverity(c.severity ?? ""),
      urgency: toUrgency(c.urgency ?? ""),
      explanation: c.explanation ?? "",
      estimate: null,
    }));

    // "Confirm before you alarm": a "stop driving" verdict is the most alarming
    // and costly thing we can tell an owner. Only when one appears do we run a
    // second, independent pass; a stop the second pass doesn't reproduce is
    // downgraded to "soon" with a note, so a one-off overreaction can't scare a
    // user off a drivable car. Non-critical diagnoses stay single-pass.
    if (causes.some((c) => c.urgency === "stop")) {
      try {
        const second = await runPass(0.5);
        const stopConfirmed = (second.causes ?? []).some((c) => toUrgency(c.urgency ?? "") === "stop");
        if (!stopConfirmed) {
          const note = fr
            ? " (gravité non confirmée à la seconde analyse — fais vérifier rapidement par précaution)"
            : " (severity not confirmed on a second pass — get it checked soon to be safe)";
          for (const c of causes) {
            if (c.urgency === "stop") {
              c.urgency = toUrgency("soon");
              c.explanation = (c.explanation ?? "") + note;
            }
          }
        }
      } catch {
        /* keep the first pass if the confirmation call fails */
      }
    }

    // Price the most likely repair.
    if (data.suggested_repair && causes[0]) {
      causes[0].estimate = await estimateRepairAI(data.suggested_repair, input);
    }

    return {
      summary: data.summary ?? "",
      causes,
      disclaimer: DIAG_DISCLAIMER[locale],
      source: "ai",
    };
  } catch (err) {
    console.error("diagnoseMedia failed:", err);
    return null;
  }
}
