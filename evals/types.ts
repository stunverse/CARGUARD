// =====================================================================
// CarGuard AI — evaluation harness: case schema
//
// A labeled test set lets us MEASURE the reliability of each analysis path and
// catch regressions when prompts/models/schemas change. Cases live as JSON in
// evals/cases/*.json; media files referenced by `media` live in evals/media/.
// =====================================================================

export interface CaseInput {
  make?: string;
  model?: string;
  year?: number;
  region?: "idf" | "grande_ville" | "ville" | "rural";
  garageType?: "concession" | "independant" | "centre_auto";
  locale?: "fr" | "en";
}

// Deterministic: symptom -> rule-based causes (runs without API keys).
export interface SymptomCase {
  id: string;
  type: "symptom";
  symptomCode: string;
  input: CaseInput;
  expect: {
    /** The top cause label must contain this substring (case-insensitive). */
    topCauseIncludes?: string;
    urgency?: "ok" | "soon" | "stop";
    minCauses?: number;
  };
}

// AI: engine noise / photo -> fault diagnosis (needs GEMINI key + media file).
export interface DiagnosisMediaCase {
  id: string;
  type: "diagnosisMedia";
  kind: "audio" | "photo";
  /** Path relative to evals/media/. */
  media: string;
  mimeType: string;
  input: CaseInput;
  expect: {
    /** At least one cause label must contain one of these (case-insensitive). */
    causeIncludesAny: string[];
    minCauses?: number;
  };
}

// AI: photographed/PDF garage quote -> overcharge analysis (needs GEMINI key).
export interface QuoteCase {
  id: string;
  type: "quote";
  media: string;
  mimeType: string;
  input: CaseInput;
  expect: {
    verdict: "fair" | "overpriced" | "abusive";
    /** Labels expected to be flagged eleve/abusif (recall check). */
    overchargedLabelsAny?: string[];
  };
}

// AI: inspection photo -> damage/repaint analysis (needs ANTHROPIC key).
export interface PhotoCase {
  id: string;
  type: "photo";
  media: string;
  code: string; // PhotoPointCode
  input: CaseInput;
  expect: {
    /** True if the photo is of a clean panel (no issue should be flagged). */
    clean?: boolean;
    /** At least one of these issue types should be detected. */
    issueTypesAny?: string[];
  };
}

export type EvalCase = SymptomCase | DiagnosisMediaCase | QuoteCase | PhotoCase;

export interface CaseResult {
  id: string;
  suite: EvalCase["type"];
  status: "pass" | "fail" | "skip";
  detail: string;
}
