import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const FIELDS = [
  "nickname", "make", "model", "year", "generation", "trim", "engine",
  "fuel_type", "transmission", "vin", "plate", "mileage", "region",
  "garage_type", "is_primary",
];

// PATCH /api/garage/vehicles/[id]
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const update: Record<string, unknown> = {};
  for (const k of FIELDS) if (k in body) update[k] = body[k];
  if ("year" in update && update.year) update.year = Number(update.year);
  if ("mileage" in update && update.mileage) update.mileage = Number(update.mileage);

  const { error } = await supabase.from("owner_vehicles").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// DELETE /api/garage/vehicles/[id] — cascades reminders.
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase.from("owner_vehicles").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
