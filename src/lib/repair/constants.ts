// Client-safe types + labels for the repair pricing (no server deps).

export type VehicleClass = "city" | "compact" | "suv" | "premium" | "van";
export type Region = "idf" | "grande_ville" | "ville" | "rural";
export type GarageType = "concession" | "independant" | "centre_auto";

export const REGION_LABEL: Record<Region, { fr: string; en: string }> = {
  idf: { fr: "Paris / Île-de-France", en: "Paris / Île-de-France" },
  grande_ville: { fr: "Grande agglomération", en: "Large city" },
  ville: { fr: "Ville moyenne", en: "Mid-size town" },
  rural: { fr: "Rural / petite ville", en: "Rural / small town" },
};

export const GARAGE_LABEL: Record<GarageType, { fr: string; en: string }> = {
  concession: { fr: "Concession (réseau constructeur)", en: "Franchised dealer" },
  independant: { fr: "Garage indépendant", en: "Independent garage" },
  centre_auto: { fr: "Centre auto (Norauto, Feu Vert…)", en: "Auto centre chain" },
};

export const VEHICLE_CLASS_LABEL: Record<VehicleClass, { fr: string; en: string }> = {
  city: { fr: "Citadine", en: "City car" },
  compact: { fr: "Compacte / berline", en: "Compact / saloon" },
  suv: { fr: "SUV / monospace", en: "SUV / MPV" },
  premium: { fr: "Premium", en: "Premium" },
  van: { fr: "Utilitaire", en: "Van" },
};
