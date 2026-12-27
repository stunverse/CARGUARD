import { NextResponse, type NextRequest } from "next/server";
import { diagnoseSymptom, diagnoseMedia } from "@/lib/diagnosis/analyze";
import { mediaWithinLimit } from "@/lib/ai/client";
import { createClient } from "@/lib/supabase/server";
import { gateDailyTool } from "@/lib/billing/entitlement";
import type { EstimateInput, GarageType, Region } from "@/lib/repair/pricing";

export const runtime = "nodejs";
export const maxDuration = 120;

const REGIONS = ["idf", "grande_ville", "ville", "rural"];
const GARAGES = ["concession", "independant", "centre_auto"];

// POST /api/diagnose
// Body: { mode: "symptom"|"audio"|"photo", symptomCode?, base64?, mimeType?,
//         make, model, year?, region?, garageType?, locale? }
export async function POST(request: NextRequest) {
  const gate = await gateDailyTool(await createClient());
  if (gate.blocked) return NextResponse.json({ error: "Subscription required.", code: gate.code }, { status: gate.status });

  const body = await request.json().catch(() => ({}));
  const input: EstimateInput = {
    make: typeof body.make === "string" ? body.make : null,
    model: typeof body.model === "string" ? body.model : null,
    year: body.year ? Number(body.year) : null,
    region: REGIONS.includes(body.region) ? (body.region as Region) : "ville",
    garageType: GARAGES.includes(body.garageType) ? (body.garageType as GarageType) : "independant",
    locale: body.locale === "en" ? "en" : "fr",
  };

  if (body.mode === "symptom" && typeof body.symptomCode === "string") {
    const result = diagnoseSymptom(body.symptomCode, input);
    if (result) return NextResponse.json({ result });
    return NextResponse.json({ error: "Unknown symptom." }, { status: 400 });
  }

  if ((body.mode === "audio" || body.mode === "photo") && typeof body.base64 === "string") {
    if (!mediaWithinLimit(body.base64)) {
      return NextResponse.json({ error: "Media too large.", code: "too_large" }, { status: 413 });
    }
    const mimeType = typeof body.mimeType === "string" && body.mimeType
      ? body.mimeType
      : body.mode === "audio" ? "audio/webm" : "image/jpeg";
    const audioFeatures =
      body.audioFeatures && typeof body.audioFeatures === "object" ? body.audioFeatures : null;
    const result = await diagnoseMedia({ base64: body.base64, mimeType, kind: body.mode, input, audioFeatures });
    if (result) return NextResponse.json({ result });
    return NextResponse.json({ error: "Analysis unavailable.", code: "ai_unavailable" }, { status: 503 });
  }

  return NextResponse.json({ error: "Invalid request." }, { status: 400 });
}
