import type { ShareReport } from "@/components/yuka/share-bar";

// Persist a completed analysis to the user's history. Best-effort and
// fire-and-forget — it must never block or break the result UX. The full
// ShareReport is stored so the entry can be re-viewed, re-shared and re-exported
// later from the history timeline.
export async function saveHistory(
  kind: "symptom" | "audio" | "photo" | "devis" | "repair_estimate",
  report: ShareReport,
): Promise<void> {
  try {
    await fetch("/api/garage/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, title: report.title, result: report }),
    });
  } catch {
    /* ignore — history is a convenience, not critical path */
  }
}
