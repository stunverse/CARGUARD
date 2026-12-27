import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { gateDailyTool } from "@/lib/billing/entitlement";
import { decodeVin, lookupPlate, type VehicleLookupResult } from "@/lib/vehicle-lookup";

export const runtime = "nodejs";
export const maxDuration = 20;

// Normalize the shared lookup result into the shape the VehicleIdentifier
// component consumes, mapping the fuel enum to the app's localized values.
const FUEL: Record<"en" | "fr", Record<string, string>> = {
  fr: { gasoline: "essence", diesel: "diesel", electric: "electrique", hybrid: "hybride", lpg: "gpl" },
  en: { gasoline: "gasoline", diesel: "diesel", electric: "electric", hybrid: "hybrid", lpg: "lpg" },
};
function toVehicle(d: VehicleLookupResult, locale: "en" | "fr", plate?: string) {
  return {
    make: d.make ?? null,
    model: d.model ?? null,
    year: d.year ?? null,
    fuelType: d.fuel_type ? FUEL[locale][d.fuel_type] ?? d.fuel_type : null,
    trim: d.trim ?? null,
    vin: d.vin ?? null,
    plate: plate ?? null,
  };
}

const MSG = {
  fr: {
    auth: "Connecte-toi pour continuer.",
    sub: "Abonnement requis.",
    bad: "Requête invalide.",
    notFound: "Véhicule introuvable.",
    plateOff: "La recherche par plaque n'est pas encore activée. Utilise le VIN ou la saisie manuelle.",
    missing: "Fournis un VIN ou une plaque.",
  },
  en: {
    auth: "Sign in to continue.",
    sub: "Subscription required.",
    bad: "Invalid request.",
    notFound: "Vehicle not found.",
    plateOff: "Plate lookup isn't enabled yet. Use the VIN or enter the details manually.",
    missing: "Provide a VIN or a plate.",
  },
};

// POST /api/vehicle/lookup { vin?, plate?, country? }
// Daily-tool vehicle auto-fill. VIN decode is free (NHTSA); plate lookup uses
// the configured provider (paid) and returns 501 when none is set up.
export async function POST(req: Request) {
  // Respect the subscription gate (no-op until enforcement is turned on).
  const gate = await gateDailyTool(await createClient());

  let body: { vin?: string; plate?: string; country?: string; locale?: string } = {};
  try {
    body = await req.json();
  } catch {
    // fall through with empty body (handled below)
  }
  const locale: "en" | "fr" = body.locale === "fr" ? "fr" : "en";
  const m = MSG[locale];

  if (gate.blocked) {
    return NextResponse.json(
      { error: gate.code === "auth_required" ? m.auth : m.sub, code: gate.code },
      { status: gate.status },
    );
  }

  const vin = body.vin?.trim();
  const plate = body.plate?.trim();

  if (vin) {
    const r = await decodeVin(vin);
    if (!r.ok || !r.data) {
      return NextResponse.json({ error: r.message ?? m.notFound, code: "vin_not_found" }, { status: 404 });
    }
    return NextResponse.json({ vehicle: toVehicle(r.data, locale) });
  }

  if (plate) {
    const r = await lookupPlate(plate, body.country || "US");
    if (!r.configured) {
      return NextResponse.json(
        { error: r.message ?? m.plateOff, code: "plate_not_configured" },
        { status: 501 },
      );
    }
    if (!r.ok || !r.data) {
      return NextResponse.json({ error: r.message ?? m.notFound, code: "plate_not_found" }, { status: 404 });
    }
    return NextResponse.json({ vehicle: toVehicle(r.data, locale, plate.replace(/\s/g, "").toUpperCase()) });
  }

  return NextResponse.json({ error: m.missing, code: "missing_input" }, { status: 400 });
}
