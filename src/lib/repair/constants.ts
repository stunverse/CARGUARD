// Client-safe types + labels for the repair pricing (no server deps).

export type VehicleClass = "city" | "compact" | "suv" | "premium" | "van" | "truck";
export type Region = "idf" | "grande_ville" | "ville" | "rural";
export type GarageType = "concession" | "independant" | "centre_auto";

// Country-agnostic area tiers (keys kept for stored data; labels are generic
// so they read naturally in any market — no France-specific place names).
export const REGION_LABEL: Record<Region, { fr: string; en: string }> = {
  idf: { fr: "Grande métropole", en: "Major metro area" },
  grande_ville: { fr: "Grande ville", en: "Large city" },
  ville: { fr: "Ville moyenne", en: "Town / small city" },
  rural: { fr: "Zone rurale", en: "Rural / small town" },
};

export const GARAGE_LABEL: Record<GarageType, { fr: string; en: string }> = {
  concession: { fr: "Concession (constructeur)", en: "Franchised dealer" },
  independant: { fr: "Garage indépendant", en: "Independent garage" },
  centre_auto: { fr: "Centre-auto / chaîne", en: "Auto service chain" },
};

export const VEHICLE_CLASS_LABEL: Record<VehicleClass, { fr: string; en: string }> = {
  city: { fr: "Citadine", en: "City car" },
  compact: { fr: "Compacte / berline", en: "Compact / saloon" },
  suv: { fr: "SUV / monospace", en: "SUV / MPV" },
  premium: { fr: "Premium", en: "Premium" },
  van: { fr: "Utilitaire", en: "Van" },
  truck: { fr: "Pick-up / gros 4x4", en: "Pickup truck" },
};
