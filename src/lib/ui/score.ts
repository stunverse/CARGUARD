// Yuka-style score → colour scale + verdict wording.
// Higher score = healthier / lower risk.

export interface ScoreColor {
  main: string; // ring + accent
  soft: string; // soft background tint
  track: string; // unfilled ring
  label: string; // verdict word
}

const TRACK = "#e9ecf1";

export function scoreColor(score: number): ScoreColor {
  if (score >= 75) return { main: "#17c964", soft: "#e6f9ee", track: TRACK, label: "Bon état" };
  if (score >= 55) return { main: "#ff9f1a", soft: "#fff4e5", track: TRACK, label: "À surveiller" };
  if (score >= 35) return { main: "#ff5630", soft: "#ffeae3", track: TRACK, label: "Risque élevé" };
  return { main: "#e5114e", soft: "#ffe4ec", track: TRACK, label: "Critique" };
}

// Severity (a cause / issue) → dot colour.
export function severityColor(severity: string): string {
  switch (severity) {
    case "critical": return "#e5114e";
    case "high": return "#ff5630";
    case "moderate": return "#ff9f1a";
    case "low": return "#17c964";
    default: return "#9aa3af";
  }
}

// Map a diagnosis's top cause (severity + urgency) to a 0-100 health score.
export function diagnosisScore(severity: string, urgency: string): number {
  const base: Record<string, number> = { critical: 22, high: 46, moderate: 62, low: 82, none: 90 };
  const adj: Record<string, number> = { stop: -12, soon: -6, ok: 0 };
  const s = (base[severity] ?? 60) + (adj[urgency] ?? 0);
  return Math.max(10, Math.min(95, s));
}
