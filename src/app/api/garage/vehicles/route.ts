import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { suggestReminders } from "@/lib/garage/reminders";

export const runtime = "nodejs";

const FIELDS = [
  "nickname", "make", "model", "year", "generation", "trim", "engine",
  "fuel_type", "transmission", "vin", "plate", "mileage", "region",
  "garage_type", "is_primary",
];

// GET /api/garage/vehicles — list the current user's owned vehicles.
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("owner_vehicles")
    .select("*")
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ vehicles: data ?? [] });
}

// POST /api/garage/vehicles — create a vehicle + starter maintenance reminders.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const row: Record<string, unknown> = { user_id: user.id };
  for (const k of FIELDS) if (k in body && body[k] !== undefined) row[k] = body[k];
  if (body.year) row.year = Number(body.year);
  if (body.mileage) row.mileage = Number(body.mileage);

  const { data: vehicle, error } = await supabase
    .from("owner_vehicles")
    .insert(row)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Seed suggested reminders (best-effort).
  const reminders = suggestReminders(vehicle).map((r) => ({
    user_id: user.id,
    vehicle_id: vehicle.id,
    type: r.type,
    title: r.title,
    due_mileage: r.due_mileage,
    note: r.note,
  }));
  if (reminders.length) {
    await supabase.from("maintenance_reminders").insert(reminders);
  }

  return NextResponse.json({ vehicle });
}
