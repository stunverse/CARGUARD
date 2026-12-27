import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const TYPES = ["ct", "vidange", "distribution", "freins", "pneus", "revision", "assurance", "autre"];

// POST /api/garage/reminders — add a custom reminder.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  if (!body.vehicle_id || !TYPES.includes(body.type)) {
    return NextResponse.json({ error: "vehicle_id and valid type required." }, { status: 400 });
  }
  const row = {
    user_id: user.id,
    vehicle_id: body.vehicle_id,
    type: body.type,
    title: typeof body.title === "string" ? body.title : null,
    due_date: body.due_date || null,
    due_mileage: body.due_mileage ? Number(body.due_mileage) : null,
    note: typeof body.note === "string" ? body.note : null,
  };
  const { data, error } = await supabase
    .from("maintenance_reminders").insert(row).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ reminder: data });
}
