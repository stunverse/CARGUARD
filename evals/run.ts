// =====================================================================
// CarGuard AI — evaluation runner
//
//   npm run eval                 # run every case in evals/cases/*.json
//   npm run eval -- symptom      # run only the "symptom" suite
//
// Deterministic suites (symptom) run with no API keys. AI suites
// (diagnosisMedia, quote, photo) need the relevant key AND the referenced
// media file in evals/media/; otherwise the case is SKIPPED (not failed), so a
// partial environment still gives a useful signal.
//
// Exit code is non-zero if any case FAILS — wire it into CI to block
// regressions in result quality.
// =====================================================================

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { diagnoseSymptom, diagnoseMedia } from "@/lib/diagnosis/analyze";
import { analyzeQuote } from "@/lib/devis/analyze";
import { analyzeInspectionPhoto } from "@/lib/ai/functions";
import type { EvalCase, CaseResult, CaseInput } from "./types";

const CASES_DIR = join(process.cwd(), "evals", "cases");
const MEDIA_DIR = join(process.cwd(), "evals", "media");

function loadCases(): EvalCase[] {
  if (!existsSync(CASES_DIR)) return [];
  const out: EvalCase[] = [];
  for (const f of readdirSync(CASES_DIR)) {
    if (extname(f) !== ".json") continue;
    const parsed = JSON.parse(readFileSync(join(CASES_DIR, f), "utf8"));
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    out.push(...arr);
  }
  return out;
}

function toInput(c: CaseInput) {
  return {
    make: c.make ?? null,
    model: c.model ?? null,
    year: c.year ?? null,
    region: c.region ?? "ville",
    garageType: c.garageType ?? "independant",
    locale: c.locale ?? "fr",
  };
}

const inc = (hay: string, needle: string) => hay.toLowerCase().includes(needle.toLowerCase());
const mediaB64 = (rel: string) => readFileSync(join(MEDIA_DIR, rel)).toString("base64");
const hasMedia = (rel: string) => existsSync(join(MEDIA_DIR, rel));

async function runCase(c: EvalCase): Promise<CaseResult> {
  const base = { id: c.id, suite: c.type };
  try {
    // ---- Deterministic: symptom -------------------------------------
    if (c.type === "symptom") {
      const r = diagnoseSymptom(c.symptomCode, toInput(c.input));
      if (!r) return { ...base, status: "fail", detail: `unknown symptom "${c.symptomCode}"` };
      if (c.expect.minCauses && r.causes.length < c.expect.minCauses)
        return { ...base, status: "fail", detail: `${r.causes.length} causes < ${c.expect.minCauses}` };
      if (c.expect.topCauseIncludes && !inc(r.causes[0]?.label ?? "", c.expect.topCauseIncludes))
        return { ...base, status: "fail", detail: `top cause "${r.causes[0]?.label}" !⊇ "${c.expect.topCauseIncludes}"` };
      if (c.expect.urgency && r.causes[0]?.urgency !== c.expect.urgency)
        return { ...base, status: "fail", detail: `urgency ${r.causes[0]?.urgency} ≠ ${c.expect.urgency}` };
      return { ...base, status: "pass", detail: r.causes[0]?.label ?? "" };
    }

    // ---- AI: fault diagnosis from media -----------------------------
    if (c.type === "diagnosisMedia") {
      if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY)
        return { ...base, status: "skip", detail: "no GEMINI_API_KEY" };
      if (!hasMedia(c.media)) return { ...base, status: "skip", detail: `missing media ${c.media}` };
      const r = await diagnoseMedia({ base64: mediaB64(c.media), mimeType: c.mimeType, kind: c.kind, input: toInput(c.input) });
      if (!r) return { ...base, status: "fail", detail: "no result" };
      const labels = r.causes.map((x) => x.label).join(" | ");
      const hit = c.expect.causeIncludesAny.some((k) => inc(labels, k));
      if (c.expect.minCauses && r.causes.length < c.expect.minCauses)
        return { ...base, status: "fail", detail: `${r.causes.length} causes < ${c.expect.minCauses}` };
      return hit
        ? { ...base, status: "pass", detail: labels }
        : { ...base, status: "fail", detail: `none of [${c.expect.causeIncludesAny}] in "${labels}"` };
    }

    // ---- AI: quote overcharge analysis ------------------------------
    if (c.type === "quote") {
      if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY)
        return { ...base, status: "skip", detail: "no GEMINI_API_KEY" };
      if (!hasMedia(c.media)) return { ...base, status: "skip", detail: `missing media ${c.media}` };
      const r = await analyzeQuote({ base64: mediaB64(c.media), mimeType: c.mimeType, input: toInput(c.input) });
      if (!r) return { ...base, status: "fail", detail: "no result" };
      if (r.verdict !== c.expect.verdict)
        return { ...base, status: "fail", detail: `verdict ${r.verdict} ≠ ${c.expect.verdict}` };
      if (c.expect.overchargedLabelsAny?.length) {
        const flagged = r.items.filter((i) => i.verdict !== "ok").map((i) => i.label).join(" | ");
        const hit = c.expect.overchargedLabelsAny.some((k) => inc(flagged, k));
        if (!hit) return { ...base, status: "fail", detail: `expected overcharge not flagged (flagged: "${flagged}")` };
      }
      return { ...base, status: "pass", detail: r.verdict };
    }

    // ---- AI: inspection photo ---------------------------------------
    if (c.type === "photo") {
      if (!process.env.ANTHROPIC_API_KEY) return { ...base, status: "skip", detail: "no ANTHROPIC_API_KEY" };
      if (!/^https?:\/\//.test(c.media))
        return { ...base, status: "skip", detail: "photo media must be an https URL (host the image)" };
      const r = await analyzeInspectionPhoto(c.media, c.code as never, c.input.locale);
      const types = (r.detected_issues ?? []).map((i) => i.issue_type);
      if (c.expect.clean) {
        return types.length === 0
          ? { ...base, status: "pass", detail: "clean (no issues)" }
          : { ...base, status: "fail", detail: `false positives: ${types.join(", ")}` };
      }
      if (c.expect.issueTypesAny?.length) {
        const hit = c.expect.issueTypesAny.some((t) => (types as string[]).includes(t));
        return hit
          ? { ...base, status: "pass", detail: types.join(", ") }
          : { ...base, status: "fail", detail: `expected one of [${c.expect.issueTypesAny}], got [${types.join(", ")}]` };
      }
      return { ...base, status: "pass", detail: `risk ${r.risk_score}` };
    }

    return { ...base, status: "skip", detail: "unknown case type" } as CaseResult;
  } catch (err) {
    return { ...base, status: "fail", detail: err instanceof Error ? err.message : String(err) };
  }
}

async function main() {
  const filter = process.argv[2];
  const cases = loadCases().filter((c) => !filter || c.type === filter);
  if (cases.length === 0) {
    console.log("No cases found in evals/cases/. Add some (see evals/README.md).");
    return;
  }

  const results: CaseResult[] = [];
  for (const c of cases) results.push(await runCase(c));

  // Per-suite + overall tally.
  const suites = [...new Set(results.map((r) => r.suite))];
  const icon = { pass: "✅", fail: "❌", skip: "⚪️" } as const;
  console.log("\nCarGuard reliability evals\n" + "=".repeat(28));
  for (const r of results) console.log(`${icon[r.status]}  [${r.suite}] ${r.id} — ${r.detail}`);

  console.log("\nSummary");
  let failed = 0;
  for (const s of suites) {
    const rs = results.filter((r) => r.suite === s);
    const pass = rs.filter((r) => r.status === "pass").length;
    const fail = rs.filter((r) => r.status === "fail").length;
    const skip = rs.filter((r) => r.status === "skip").length;
    const scored = pass + fail;
    const acc = scored ? Math.round((pass / scored) * 100) : 0;
    failed += fail;
    console.log(`  ${s}: ${pass}/${scored} passed (${acc}%)${skip ? `, ${skip} skipped` : ""}`);
  }
  const totPass = results.filter((r) => r.status === "pass").length;
  const totScored = results.filter((r) => r.status !== "skip").length;
  console.log(`  OVERALL: ${totPass}/${totScored} passed${totScored ? ` (${Math.round((totPass / totScored) * 100)}%)` : ""}\n`);

  if (failed > 0) process.exit(1);
}

main();
