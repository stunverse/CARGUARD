// =====================================================================
// CarGuard AI — Repair pricing engine (part + labour, per model)
//
// Turns a vehicle + repair operation into an ITEMISED estimate:
//   • Part price (aftermarket vs OEM range), scaled by vehicle class
//   • Labour (hours × regional hourly rate × garage type)
//   • Total range + an "overcharge" threshold (anti-rip-off)
//
// MVP maths on curated data (operations.ts). Swap the inputs for licensed
// data later (TecDoc parts, TecRMI/Autodata labour times) without touching
// the callers. An AI fallback covers operations outside the catalogue.
// =====================================================================

import {
  findOperation,
  PART_USD_RANGE,
  REPAIR_CATEGORY_LABEL,
  type RepairCategory,
  type RepairOperation,
} from "./operations";
import type { GarageType, Region, VehicleClass } from "./constants";
import { isVisionConfigured, runStructuredVision } from "@/lib/ai/client";
import { localeCurrency, type Locale } from "@/lib/i18n";

export type { GarageType, Region, VehicleClass } from "./constants";

// Average independent-garage labour rate by area tier, per currency
// (indicative, editable). The display currency and these rates are picked
// together from the user's locale so the maths stay consistent per market.
const REGION_RATE: Record<"EUR" | "USD", Record<Region, number>> = {
  EUR: { idf: 90, grande_ville: 72, ville: 62, rural: 55 },
  USD: { idf: 125, grande_ville: 110, ville: 95, rural: 85 },
};
const GARAGE_MULT: Record<GarageType, number> = { concession: 1.3, independant: 1.0, centre_auto: 0.95 };
const LABOR_CLASS: Record<VehicleClass, number> = { city: 0.95, compact: 1.0, suv: 1.15, premium: 1.3, van: 1.2, truck: 1.25 };
const PART_CLASS: Record<VehicleClass, number> = { city: 0.9, compact: 1.0, suv: 1.2, premium: 1.6, van: 1.15, truck: 1.3 };

const PREMIUM_MAKES = new Set([
  // Europe
  "bmw", "audi", "mercedes", "mercedes-benz", "volvo", "lexus", "jaguar",
  "land rover", "porsche", "mini", "alfa romeo", "ds", "infiniti",
  // US / premium brands common in the US
  "cadillac", "lincoln", "acura", "genesis", "tesla", "polestar", "rivian",
]);
// Muscle / sports models (priced like premium even on mainstream makes).
const SPORT_HINTS = ["mustang", "corvette", "camaro", "challenger", "charger", "gt-r", "gtr", "supra", "miata", "mx-5", "stingray"];
// Full-size & mid-size pickups (mostly a US segment) — their own class.
const TRUCK_HINTS = [
  "f-150", "f150", "f-250", "f250", "f-350", "f350", "f-series",
  "silverado", "sierra", "ram ", "1500", "2500", "3500", "tundra", "tacoma",
  "titan", "ridgeline", "colorado", "canyon", "ranger", "frontier", "gladiator",
  "maverick", "hilux", "dakota", "avalanche",
];
const SUV_HINTS = [
  // Europe
  "captiva", "3008", "5008", "tiguan", "qashqai", "kadjar", "x-trail", "duster", "sportage", "tucson", "rav4", "cr-v", "x1", "x3", "q3", "q5", "gla", "glc", "2008", "juke", "kuga", "ecosport", "t-roc", "tiggo", "austral", "arkana",
  // US / common in the US
  "wrangler", "cherokee", "compass", "renegade", "grand cherokee", "explorer", "escape", "edge", "expedition", "bronco", "equinox", "traverse", "tahoe", "suburban", "blazer", "trailblazer", "highlander", "4runner", "sequoia", "pilot", "passport", "rogue", "pathfinder", "murano", "armada", "telluride", "sorento", "santa fe", "palisade", "cx-5", "cx-9", "cx-50", "cx-30", "outback", "forester", "ascent", "crosstrek", "durango", "grand cherokee", "model y", "model x", "mach-e", "xc60", "xc90", "x5", "q7", "gle",
  // more US crossovers / SUVs
  "yukon", "acadia", "terrain", "kicks", "rogue sport", "encore", "enclave", "envision", "envista", "trax", "kona", "venue", "atlas", "tiguan", "crv", "hr-v", "cr-v", "seltos", "sportage",
  "journey", "hornet", "cx-3", "cx-30", "cx-50", "cx-70", "cx-90", "nautilus", "aviator", "corsair",
];
const CITY_HINTS = [
  "clio", "208", "207", "c3", "500", "twingo", "aygo", "108", "up", "fiesta", "polo", "corsa", "micra", "ibiza", "sandero", "picanto", "i10", "i20", "yaris", "mii", "citigo", "fabia", "swift",
  // US-market small cars
  "mirage", "spark", "fit", "versa", "rio", "accent", "sonic",
];
const VAN_HINTS = [
  "kangoo", "berlingo", "partner", "caddy", "transit", "trafic", "vivaro", "boxer", "jumper", "ducato", "expert", "scudo", "master", "movano",
  // US minivans / cargo vans
  "grand caravan", "pacifica", "voyager", "town & country", "town and country", "odyssey", "sienna", "carnival", "express", "savana", "promaster", "metris",
];

export function vehicleClass(make?: string | null, model?: string | null): VehicleClass {
  const mk = (make || "").toLowerCase().trim();
  const md = (make ? `${make} ` : "").toLowerCase() + (model || "").toLowerCase();
  if (PREMIUM_MAKES.has(mk)) return "premium";
  if (SPORT_HINTS.some((h) => md.includes(h))) return "premium";
  if (TRUCK_HINTS.some((h) => md.includes(h))) return "truck";
  if (VAN_HINTS.some((h) => md.includes(h))) return "van";
  if (SUV_HINTS.some((h) => md.includes(h))) return "suv";
  if (CITY_HINTS.some((h) => md.includes(h))) return "city";
  return "compact";
}

export interface EstimateInput {
  make?: string | null;
  model?: string | null;
  year?: number | null;
  region?: Region;
  garageType?: GarageType;
  locale?: "fr" | "en";
}

export interface RepairEstimate {
  operation: string;
  category: RepairCategory;
  categoryLabel: string;
  vehicleLabel: string;
  vehicleClass: VehicleClass;
  labor: { hours: number; rate: number; cost: number };
  part: { aftermarket: [number, number]; oem: [number, number] };
  total: { low: number; high: number };
  overchargeThreshold: number;
  note: string | null;
  disclaimer: string;
  source: "catalog" | "ai";
}

const r = (n: number) => Math.round(n);

function currencyFor(locale: "fr" | "en"): "EUR" | "USD" {
  return localeCurrency(locale as Locale) === "EUR" ? "EUR" : "USD";
}

function hourlyRate(region: Region, garage: GarageType, currency: "EUR" | "USD"): number {
  return r(REGION_RATE[currency][region] * GARAGE_MULT[garage]);
}

function vehLabel(i: EstimateInput): string {
  return [i.year, i.make, i.model].filter(Boolean).join(" ").trim() || (i.locale === "fr" ? "Votre véhicule" : "Your vehicle");
}

function disclaimerFor(locale: "fr" | "en"): string {
  return locale === "fr"
    ? "Estimation indicative (fourchette marché) pour vous situer face à un devis. Les prix réels varient selon la pièce, l'état et le garage. Ce n'est pas un devis."
    : "Indicative market-range estimate to benchmark a quote. Real prices vary by part, condition and garage. This is not a formal quote.";
}

// Deterministic estimate from the curated catalogue.
export function estimateRepair(code: string, input: EstimateInput): RepairEstimate | null {
  const op = findOperation(code);
  if (!op) return null;
  return buildEstimate(op, input, "catalog");
}

function buildEstimate(op: RepairOperation, input: EstimateInput, source: "catalog" | "ai"): RepairEstimate {
  const locale = input.locale ?? "fr";
  const region = input.region ?? "ville";
  const garage = input.garageType ?? "independant";
  const cls = vehicleClass(input.make, input.model);

  const currency = currencyFor(locale);
  const rate = hourlyRate(region, garage, currency);
  const hours = Math.round(op.laborHours * LABOR_CLASS[cls] * 10) / 10;
  const labor = r(hours * rate);

  // US parts use the curated USD catalogue; otherwise the EUR base. The AI
  // fallback (code "ai") already returns values in the right currency.
  const usd = currency === "USD" ? PART_USD_RANGE[op.code] : undefined;
  const [basePartLow, basePartHigh] = usd ? usd : [op.partLow, op.partHigh];
  const pLow = r(basePartLow * PART_CLASS[cls]);
  const pHigh = r(basePartHigh * PART_CLASS[cls]);
  const oemLow = r(pLow * op.oemFactor);
  const oemHigh = r(pHigh * op.oemFactor);

  const totalLow = labor + pLow;
  const totalHigh = labor + oemHigh;

  return {
    operation: op.label[locale],
    category: op.category,
    categoryLabel: REPAIR_CATEGORY_LABEL[op.category][locale],
    vehicleLabel: vehLabel(input),
    vehicleClass: cls,
    labor: { hours, rate, cost: labor },
    part: { aftermarket: [pLow, pHigh], oem: [oemLow, oemHigh] },
    total: { low: totalLow, high: totalHigh },
    overchargeThreshold: r(totalHigh * 1.2),
    note: op.note ? op.note[locale] : null,
    disclaimer: disclaimerFor(locale),
    source,
  };
}

// AI fallback for a free-text problem not in the catalogue. Returns the same
// shape; uses Claude (text-only) to estimate base labour hours + part range,
// then runs them through the SAME regional/class maths for consistency.
export async function estimateRepairAI(
  problemText: string,
  input: EstimateInput,
): Promise<RepairEstimate | null> {
  if (!isVisionConfigured() || !problemText.trim()) return null;
  const locale = input.locale ?? "fr";
  const currency = currencyFor(locale);
  const market = currency === "EUR" ? "France / Western Europe" : "the United States";
  try {
    const data = await runStructuredVision<{
      operation_label: string;
      category: RepairCategory;
      base_labor_hours: number;
      base_part_low_eur: number;
      base_part_high_eur: number;
      oem_factor: number;
      note?: string;
    }>({
      system:
        `You are CarGuard, estimating a car repair for a used-car owner in ${market}. Give realistic BASE part values for a 'compact' car in ${currency} (the app scales them for class and region, and adds labour separately). Be cautious and non-diagnostic. Output STRICT JSON only.`,
      userText: `Vehicle: ${vehLabel(input)}. Problem / requested repair: "${problemText}".
Return JSON exactly:
{
 "operation_label": string,              // short repair name${locale === "fr" ? " (in French)" : ""}
 "category": "freinage|distribution|embrayage|moteur|refroidissement|depollution|electrique|suspension|entretien",
 "base_labor_hours": number,             // typical hours for a compact car
 "base_part_low_eur": number,            // aftermarket part, low (compact), in ${currency}
 "base_part_high_eur": number,           // aftermarket part, high (compact), in ${currency}
 "oem_factor": number,                   // OEM part multiplier (1.2-1.8)
 "note": string                          // one short caution${locale === "fr" ? " in French" : ""}
}`,
    });
    const op: RepairOperation = {
      code: "ai",
      label: { fr: data.operation_label, en: data.operation_label },
      category: data.category,
      laborHours: Math.max(0.2, Number(data.base_labor_hours) || 1),
      partLow: Math.max(0, Number(data.base_part_low_eur) || 0),
      partHigh: Math.max(0, Number(data.base_part_high_eur) || 0),
      oemFactor: Math.min(2, Math.max(1, Number(data.oem_factor) || 1.5)),
      note: data.note ? { fr: data.note, en: data.note } : undefined,
    };
    return buildEstimate(op, input, "ai");
  } catch (err) {
    console.error("estimateRepairAI failed:", err);
    return null;
  }
}
