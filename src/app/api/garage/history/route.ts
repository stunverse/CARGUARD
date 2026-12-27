import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const KINDS = ["symptom", "audio", "photo", "devis", "repair_estimate"];

// GET /api/garage/history — the current user's recent tool analyses, newest first.
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("diagnosis_history")
    .select("id, kind, title, result, vehicle_id, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ history: data ?? [] });
}

// POST /api/garage/history — save a completed analysis (fire-and-forget from the tools).
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  if (!KINDS.includes(body.kind)) {
    return NextResponse.json({ error: "Valid kind required." }, { status: 400 });
  }
  const row = {
    user_id: user.id,
    kind: body.kind,
    title: typeof body.title === "string" ? body.title.slice(0, 200) : null,
    result: body.result ?? null,
    vehicle_id: body.vehicle_id || null,
  };
  const { data, error } = await supabase
    .from("diagnosis_history")
    .insert(row)
    .select("id, kind, title, result, vehicle_id, created_at")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ entry: data });
}
