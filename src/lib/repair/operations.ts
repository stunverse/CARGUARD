// =====================================================================
// CarGuard AI — Repair pricing: catalogue of common operations
//
// MVP data (France). Each operation carries a BASE labour time and a BASE
// aftermarket part range, calibrated for a "compact" car; the pricing engine
// then scales them by the vehicle class + regional labour rate.
// This is deliberately swappable later for licensed data (TecDoc parts +
// TecRMI/Autodata labour times) without changing the engine or UI.
// =====================================================================

export type RepairCategory =
  | "freinage"
  | "distribution"
  | "embrayage"
  | "moteur"
  | "refroidissement"
  | "depollution"
  | "electrique"
  | "suspension"
  | "entretien";

export interface RepairOperation {
  code: string;
  label: { fr: string; en: string };
  category: RepairCategory;
  laborHours: number; // base hours for a "compact" car
  partLow: number; // aftermarket part, low end (compact), EUR
  partHigh: number; // aftermarket part, high end (compact), EUR
  oemFactor: number; // OEM/genuine part ≈ aftermarket × this
  note?: { fr: string; en: string };
}

export const REPAIR_CATEGORY_LABEL: Record<RepairCategory, { fr: string; en: string }> = {
  freinage: { fr: "Freinage", en: "Braking" },
  distribution: { fr: "Distribution", en: "Timing" },
  embrayage: { fr: "Embrayage", en: "Clutch" },
  moteur: { fr: "Moteur", en: "Engine" },
  refroidissement: { fr: "Refroidissement", en: "Cooling" },
  depollution: { fr: "Dépollution", en: "Emissions" },
  electrique: { fr: "Électrique", en: "Electrical" },
  suspension: { fr: "Suspension", en: "Suspension" },
  entretien: { fr: "Entretien", en: "Servicing" },
};

export const REPAIR_OPERATIONS: RepairOperation[] = [
  // ---- Entretien ----
  { code: "vidange", label: { fr: "Vidange + filtre à huile", en: "Oil + filter service" }, category: "entretien", laborHours: 0.6, partLow: 45, partHigh: 95, oemFactor: 1.3 },
  { code: "filtres_entretien", label: { fr: "Filtres (air, habitacle, carburant)", en: "Filters (air, cabin, fuel)" }, category: "entretien", laborHours: 0.8, partLow: 40, partHigh: 110, oemFactor: 1.4 },
  { code: "courroie_accessoire", label: { fr: "Courroie d'accessoires", en: "Accessory belt" }, category: "entretien", laborHours: 0.8, partLow: 25, partHigh: 70, oemFactor: 1.5 },
  // ---- Freinage ----
  { code: "plaquettes_av", label: { fr: "Plaquettes de frein avant", en: "Front brake pads" }, category: "freinage", laborHours: 0.8, partLow: 35, partHigh: 75, oemFactor: 1.8 },
  { code: "disques_plaquettes_av", label: { fr: "Disques + plaquettes avant", en: "Front discs + pads" }, category: "freinage", laborHours: 1.3, partLow: 95, partHigh: 190, oemFactor: 1.8 },
  { code: "disques_plaquettes_ar", label: { fr: "Disques + plaquettes arrière", en: "Rear discs + pads" }, category: "freinage", laborHours: 1.4, partLow: 90, partHigh: 180, oemFactor: 1.8 },
  // ---- Distribution ----
  { code: "distribution_courroie", label: { fr: "Kit distribution (courroie) + pompe à eau", en: "Timing belt kit + water pump" }, category: "distribution", laborHours: 4.5, partLow: 180, partHigh: 340, oemFactor: 1.5, note: { fr: "À faire selon l'intervalle constructeur ; vital.", en: "Due per manufacturer interval; critical." } },
  { code: "distribution_chaine", label: { fr: "Chaîne de distribution", en: "Timing chain" }, category: "distribution", laborHours: 6.5, partLow: 260, partHigh: 520, oemFactor: 1.5 },
  // ---- Embrayage ----
  { code: "embrayage", label: { fr: "Kit d'embrayage", en: "Clutch kit" }, category: "embrayage", laborHours: 5.0, partLow: 210, partHigh: 390, oemFactor: 1.5 },
  { code: "embrayage_volant", label: { fr: "Embrayage + volant moteur bi-masse", en: "Clutch + dual-mass flywheel" }, category: "embrayage", laborHours: 5.5, partLow: 460, partHigh: 780, oemFactor: 1.4 },
  // ---- Moteur ----
  { code: "turbo", label: { fr: "Turbocompresseur", en: "Turbocharger" }, category: "moteur", laborHours: 4.0, partLow: 440, partHigh: 900, oemFactor: 1.6 },
  { code: "joint_culasse", label: { fr: "Joint de culasse", en: "Head gasket" }, category: "moteur", laborHours: 8.5, partLow: 110, partHigh: 260, oemFactor: 1.6, note: { fr: "Main-d'œuvre lourde ; peut révéler une culasse à rectifier.", en: "Heavy labour; may reveal a head needing machining." } },
  { code: "injecteur", label: { fr: "Injecteur (diesel, à l'unité)", en: "Diesel injector (each)" }, category: "moteur", laborHours: 1.5, partLow: 130, partHigh: 360, oemFactor: 1.5 },
  { code: "demarreur", label: { fr: "Démarreur", en: "Starter motor" }, category: "moteur", laborHours: 1.2, partLow: 120, partHigh: 300, oemFactor: 1.6 },
  // ---- Refroidissement ----
  { code: "pompe_eau", label: { fr: "Pompe à eau (seule)", en: "Water pump (standalone)" }, category: "refroidissement", laborHours: 2.0, partLow: 40, partHigh: 110, oemFactor: 1.5 },
  { code: "thermostat", label: { fr: "Thermostat", en: "Thermostat" }, category: "refroidissement", laborHours: 1.2, partLow: 25, partHigh: 80, oemFactor: 1.6 },
  { code: "radiateur", label: { fr: "Radiateur de refroidissement", en: "Cooling radiator" }, category: "refroidissement", laborHours: 2.2, partLow: 90, partHigh: 220, oemFactor: 1.6 },
  // ---- Dépollution ----
  { code: "egr", label: { fr: "Vanne EGR", en: "EGR valve" }, category: "depollution", laborHours: 1.5, partLow: 120, partHigh: 320, oemFactor: 1.6 },
  { code: "fap", label: { fr: "Filtre à particules (FAP)", en: "Diesel particulate filter (DPF)" }, category: "depollution", laborHours: 2.0, partLow: 250, partHigh: 900, oemFactor: 1.7 },
  // ---- Électrique ----
  { code: "alternateur", label: { fr: "Alternateur", en: "Alternator" }, category: "electrique", laborHours: 1.3, partLow: 150, partHigh: 350, oemFactor: 1.6 },
  { code: "batterie", label: { fr: "Batterie", en: "Battery" }, category: "electrique", laborHours: 0.4, partLow: 90, partHigh: 210, oemFactor: 1.2 },
  { code: "bougies_prechauffage", label: { fr: "Bougies de préchauffage (jeu)", en: "Glow plugs (set)" }, category: "electrique", laborHours: 1.2, partLow: 40, partHigh: 120, oemFactor: 1.5 },
  // ---- Suspension ----
  { code: "amortisseurs_av", label: { fr: "Amortisseurs avant (paire)", en: "Front shock absorbers (pair)" }, category: "suspension", laborHours: 1.8, partLow: 90, partHigh: 230, oemFactor: 1.5 },
  { code: "rotule_biellette", label: { fr: "Rotule / biellette de direction", en: "Steering ball joint / link" }, category: "suspension", laborHours: 0.9, partLow: 20, partHigh: 70, oemFactor: 1.6 },
  { code: "roulement_roue", label: { fr: "Roulement de roue", en: "Wheel bearing" }, category: "suspension", laborHours: 1.4, partLow: 40, partHigh: 120, oemFactor: 1.6 },
];

// US aftermarket part ranges (USD) for a "compact" car, by operation code.
// Used instead of the EUR base when the user's market is the US, so parts read
// at real US prices (RockAuto / AutoZone / O'Reilly level, not dealer). The
// engine still scales these by vehicle class and adds labour separately.
// Curated MVP figures — swap for licensed US parts data later.
export const PART_USD_RANGE: Record<string, [number, number]> = {
  // Servicing
  vidange: [35, 75],
  filtres_entretien: [30, 100],
  courroie_accessoire: [20, 65],
  // Braking
  plaquettes_av: [30, 85],
  disques_plaquettes_av: [90, 200],
  disques_plaquettes_ar: [85, 190],
  // Timing
  distribution_courroie: [110, 300],
  distribution_chaine: [150, 480],
  // Clutch
  embrayage: [150, 420],
  embrayage_volant: [420, 850],
  // Engine
  turbo: [400, 1000],
  joint_culasse: [70, 240],
  injecteur: [120, 380],
  demarreur: [100, 300],
  // Cooling
  pompe_eau: [35, 120],
  thermostat: [15, 70],
  radiateur: [80, 230],
  // Emissions
  egr: [90, 330],
  fap: [350, 1200],
  // Electrical
  alternateur: [120, 350],
  batterie: [100, 250],
  bougies_prechauffage: [40, 130],
  // Suspension
  amortisseurs_av: [90, 260],
  rotule_biellette: [20, 80],
  roulement_roue: [35, 130],
};

export function findOperation(code: string): RepairOperation | undefined {
  return REPAIR_OPERATIONS.find((o) => o.code === code);
}
