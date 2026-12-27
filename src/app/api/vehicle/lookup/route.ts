import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { gateDailyTool } from "@/lib/billing/entitlement";
import { decodeVin, lookupPlate, type VehicleLookupResult } from "@/lib/vehicle-lookup";

export const runtime = "nodejs";
export const maxDuration = 20;

// Normalize the shared lookup result into the shape the VehicleIdentifier
// component consumes, mapping the fuel enum to the app's French values.
const FUEL_FR: Record<string, string> = {
  gasoline: "essence",
  diesel: "diesel",
  electric: "electrique",
  hybrid: "hybride",
  lpg: "gpl",
};
function toVehicle(d: VehicleLookupResult, plate?: string) {
  return {
    make: d.make ?? null,
    model: d.model ?? null,
    year: d.year ?? null,
    fuelType: d.fuel_type ? FUEL_FR[d.fuel_type] ?? d.fuel_type : null,
    trim: d.trim ?? null,
    vin: d.vin ?? null,
    plate: plate ?? null,
  };
}

// POST /api/vehicle/lookup { vin?, plate?, country? }
// Daily-tool vehicle auto-fill. VIN decode is free (NHTSA); plate lookup uses
// the configured provider (paid) and returns 501 when none is set up.
export async function POST(req: Request) {
  // Respect the subscription gate (no-op until enforcement is turned on).
  const gate = await gateDailyTool(await createClient());
  if (gate.blocked) {
    return NextResponse.json(
      { error: gate.code === "auth_required" ? "Connecte-toi pour continuer." : "Abonnement requis.", code: gate.code },
      { status: gate.status },
    );
  }

  let body: { vin?: string; plate?: string; country?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide.", code: "bad_request" }, { status: 400 });
  }

  const vin = body.vin?.trim();
  const plate = body.plate?.trim();

  if (vin) {
    const r = await decodeVin(vin);
    if (!r.ok || !r.data) {
      return NextResponse.json({ error: r.message ?? "Véhicule introuvable.", code: "vin_not_found" }, { status: 404 });
    }
    return NextResponse.json({ vehicle: toVehicle(r.data) });
  }

  if (plate) {
    const r = await lookupPlate(plate, body.country || "US");
    if (!r.configured) {
      return NextResponse.json(
        { error: r.message ?? "La recherche par plaque n'est pas encore activée. Utilise le VIN ou la saisie manuelle.", code: "plate_not_configured" },
        { status: 501 },
      );
    }
    if (!r.ok || !r.data) {
      return NextResponse.json({ error: r.message ?? "Véhicule introuvable.", code: "plate_not_found" }, { status: 404 });
    }
    return NextResponse.json({ vehicle: toVehicle(r.data, plate.replace(/\s/g, "").toUpperCase()) });
  }

  return NextResponse.json({ error: "Fournis un VIN ou une plaque.", code: "missing_input" }, { status: 400 });
}
