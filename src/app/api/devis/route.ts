import { NextResponse, type NextRequest } from "next/server";
import { analyzeQuote } from "@/lib/devis/analyze";
import { mediaWithinLimit } from "@/lib/ai/client";
import { createClient } from "@/lib/supabase/server";
import { gateDailyTool } from "@/lib/billing/entitlement";
import type { EstimateInput, GarageType, Region } from "@/lib/repair/pricing";

export const runtime = "nodejs";
export const maxDuration = 120;

const REGIONS = ["idf", "grande_ville", "ville", "rural"];
const GARAGES = ["concession", "independant", "centre_auto"];

// POST /api/devis — Body: { base64, mimeType, make, model, year?, region?, garageType?, locale? }
export async function POST(request: NextRequest) {
  const gate = await gateDailyTool(await createClient());
  if (gate.blocked) return NextResponse.json({ error: "Subscription required.", code: gate.code }, { status: gate.status });

  const body = await request.json().catch(() => ({}));
  if (typeof body.base64 !== "string" || !body.base64) {
    return NextResponse.json({ error: "Provide the quote image/PDF." }, { status: 400 });
  }
  if (!mediaWithinLimit(body.base64)) {
    return NextResponse.json({ error: "File too large.", code: "too_large" }, { status: 413 });
  }
  const input: EstimateInput = {
    make: typeof body.make === "string" ? body.make : null,
    model: typeof body.model === "string" ? body.model : null,
    year: body.year ? Number(body.year) : null,
    region: REGIONS.includes(body.region) ? (body.region as Region) : "ville",
    garageType: GARAGES.includes(body.garageType) ? (body.garageType as GarageType) : "independant",
    locale: body.locale === "en" ? "en" : "fr",
  };
  const mimeType = typeof body.mimeType === "string" && body.mimeType ? body.mimeType : "image/jpeg";
  const analysis = await analyzeQuote({ base64: body.base64, mimeType, input });
  if (analysis) return NextResponse.json({ analysis });
  return NextResponse.json({ error: "Analysis unavailable.", code: "ai_unavailable" }, { status: 503 });
}
