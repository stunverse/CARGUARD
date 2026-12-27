import { NextResponse, type NextRequest } from "next/server";
import {
  estimateRepair,
  estimateRepairAI,
  type EstimateInput,
  type GarageType,
  type Region,
} from "@/lib/repair/pricing";
import { createClient } from "@/lib/supabase/server";
import { gateDailyTool } from "@/lib/billing/entitlement";

export const runtime = "nodejs";

const REGIONS = ["idf", "grande_ville", "ville", "rural"];
const GARAGES = ["concession", "independant", "centre_auto"];

// POST /api/repair/estimate
// Body: { make, model, year?, operationCode?, problemText?, region?, garageType?, locale? }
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

  // Catalogue operation (deterministic) first.
  if (typeof body.operationCode === "string" && body.operationCode) {
    const est = estimateRepair(body.operationCode, input);
    if (est) return NextResponse.json({ estimate: est });
  }

  // Free-text problem → AI fallback.
  if (typeof body.problemText === "string" && body.problemText.trim()) {
    const est = await estimateRepairAI(body.problemText, input);
    if (est) return NextResponse.json({ estimate: est });
    return NextResponse.json(
      { error: "Could not estimate this repair.", code: "ai_unavailable" },
      { status: 503 },
    );
  }

  return NextResponse.json(
    { error: "Provide operationCode or problemText." },
    { status: 400 },
  );
}
