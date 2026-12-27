// Remembers the last vehicle the user worked on, on-device (no backend), so the
// car carries across the daily tools instead of being re-typed each time.

export interface VehicleMemory {
  make?: string;
  model?: string;
  year?: string;
}

const KEY = "cg_vehicle";

export function loadVehicle(): VehicleMemory {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as VehicleMemory) : {};
  } catch {
    return {};
  }
}

export function saveVehicle(v: VehicleMemory): void {
  if (typeof window === "undefined") return;
  try {
    const clean: VehicleMemory = {};
    if (v.make?.trim()) clean.make = v.make.trim();
    if (v.model?.trim()) clean.model = v.model.trim();
    if (v.year?.trim()) clean.year = v.year.trim();
    window.localStorage.setItem(KEY, JSON.stringify(clean));
  } catch {
    /* storage unavailable (private mode) — non-fatal */
  }
}
