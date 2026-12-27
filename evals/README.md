# CarGuard AI — reliability evals

A labeled test set that **measures** how reliable the son / photo / devis
analyses are, so we can tune prompts, models and schemas with evidence instead
of guesswork — and catch regressions before they ship.

## Run

```bash
npm run eval            # all suites
npm run eval -- symptom # one suite: symptom | diagnosisMedia | quote | photo
npm run eval:audio      # deterministic DSP self-test (no keys, no media)
```

- **Deterministic suites** (`symptom`, `eval:audio`) run with no API keys — good
  for CI. The runner exits non-zero if any case **fails**, so it blocks merges.
- **AI suites** (`diagnosisMedia`, `quote`, `photo`) need the relevant key and
  the referenced media file; otherwise the case is **skipped** (not failed).

Required keys: `GEMINI_API_KEY` (audio/video + quote OCR), `ANTHROPIC_API_KEY`
(inspection photos). Export them (or use a `.env` and `dotenv`) before running
the AI suites.

## Add a case

Cases are JSON objects in `evals/cases/*.json` (a file may hold one object or an
array). Media files referenced by `media` go in `evals/media/` (git-ignored —
keep real recordings/photos out of the repo). See `evals/types.ts` for the full
schema. Examples:

```jsonc
// Deterministic — rule-based symptom path
{ "id": "overheat-thermostat", "type": "symptom", "symptomCode": "overheat",
  "input": { "locale": "fr" },
  "expect": { "topCauseIncludes": "Thermostat", "urgency": "soon" } }

// Engine noise -> fault diagnosis (needs GEMINI key + evals/media/knock.m4a)
{ "id": "knock", "type": "diagnosisMedia", "kind": "audio", "media": "knock.m4a",
  "mimeType": "audio/mp4", "input": { "make": "Renault", "model": "Clio" },
  "expect": { "causeIncludesAny": ["distribution", "chaîne"] } }

// Garage quote -> overcharge check (needs GEMINI key + evals/media/quote.jpg)
{ "id": "overpriced", "type": "quote", "media": "quote.jpg", "mimeType": "image/jpeg",
  "input": { "garageType": "concession" },
  "expect": { "verdict": "overpriced", "overchargedLabelsAny": ["plaquette"] } }

// Inspection photo -> repaint/damage (needs ANTHROPIC key; media must be an https URL)
{ "id": "repaint", "type": "photo", "media": "https://.../fender.jpg",
  "code": "front_left_45", "input": { "locale": "fr" },
  "expect": { "issueTypesAny": ["possible_repaint", "color_mismatch"] } }
```

## How to build a good set

- **Cover the money cases**: the faults/overcharges users most need caught, plus
  **clean** cases (`"expect": { "clean": true }` for photos) to measure false
  positives — a tool that cries wolf is as useless as one that misses.
- **Label from ground truth**: real repainted panels, a quote you know was
  abusive, a recording of a known fault. 20-30 well-chosen cases already give a
  meaningful precision/recall signal; grow from there.
- Re-run on every prompt/model/schema change and watch the pass rate per suite.
