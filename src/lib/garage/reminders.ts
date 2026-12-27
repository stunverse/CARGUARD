// Suggested maintenance reminders derived from a vehicle's age/mileage.
// France-oriented defaults; the user can dismiss or complete each one.

export interface OwnerVehicleLike {
  make?: string | null;
  model?: string | null;
  year?: number | null;
  mileage?: number | null;
  fuel_type?: string | null;
}

export interface SuggestedReminder {
  type: "ct" | "vidange" | "distribution" | "freins" | "pneus" | "revision" | "assurance" | "autre";
  title: string;
  due_mileage: number | null;
  note: string | null;
}

export function suggestReminders(v: OwnerVehicleLike): SuggestedReminder[] {
  const out: SuggestedReminder[] = [];
  const now = new Date();
  const age = v.year ? now.getFullYear() - v.year : null;
  const km = typeof v.mileage === "number" ? v.mileage : null;

  // Contrôle technique — 1er à 4 ans, puis tous les 2 ans.
  if (age != null && age >= 4) {
    out.push({
      type: "ct",
      title: "Contrôle technique",
      due_mileage: null,
      note: "Obligatoire : 1er à 4 ans puis tous les 2 ans. Vérifie la date sur ton dernier PV.",
    });
  }

  // Vidange — ~1 an ou 15 000 km.
  out.push({
    type: "vidange",
    title: "Vidange + filtre à huile",
    due_mileage: km != null ? km + 15000 : null,
    note: "Environ tous les 15 000 km ou une fois par an.",
  });

  // Distribution — surveiller à partir de ~100 000 km ou 6 ans (si courroie).
  if ((km != null && km >= 90000) || (age != null && age >= 6)) {
    out.push({
      type: "distribution",
      title: "Vérifier la courroie de distribution",
      due_mileage: km != null ? Math.max(km, 120000) : null,
      note: "Intervalle typique 120 000–160 000 km ou 5–7 ans. Rupture = casse moteur.",
    });
  }

  // Pneus / freins — contrôle d'usure si kilométrage élevé.
  if (km != null && km >= 60000) {
    out.push({
      type: "freins",
      title: "Contrôle plaquettes / disques",
      due_mileage: null,
      note: "À vérifier au prochain entretien.",
    });
  }

  return out.slice(0, 4);
}
