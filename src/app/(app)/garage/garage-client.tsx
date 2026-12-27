"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Car, Plus, Trash2, Check, X, Stethoscope, ReceiptText, Wrench, Bell, Star,
} from "lucide-react";
import { REGION_LABEL, GARAGE_LABEL, type Region, type GarageType } from "@/lib/repair/constants";
import { Card, IconChip, GradientButton, fieldClass } from "@/components/yuka/kit";
import { VehicleIdentifier } from "@/components/yuka/vehicle-identifier";
import { useI18n } from "@/components/i18n-provider";
import type { Locale } from "@/lib/i18n";

interface Vehicle {
  id: string; nickname: string | null; make: string | null; model: string | null;
  year: number | null; fuel_type: string | null; mileage: number | null;
  region: string; garage_type: string; is_primary: boolean;
}
interface Reminder {
  id: string; vehicle_id: string; type: string; title: string | null;
  due_date: string | null; due_mileage: number | null; status: string; note: string | null;
}

const TYPE_LABEL: Record<"en" | "fr", Record<string, string>> = {
  fr: {
    ct: "Contrôle technique", vidange: "Vidange", distribution: "Distribution",
    freins: "Freins", pneus: "Pneus", revision: "Révision", assurance: "Assurance", autre: "Autre",
  },
  en: {
    ct: "Safety inspection", vidange: "Oil change", distribution: "Timing belt",
    freins: "Brakes", pneus: "Tires", revision: "Service", assurance: "Insurance", autre: "Other",
  },
};

export function GarageClient({
  initialVehicles, initialReminders,
}: {
  initialVehicles: Vehicle[]; initialReminders: Reminder[]; userEmail: string;
}) {
  const router = useRouter();
  const { locale } = useI18n();
  const fr = locale === "fr";
  const nf = fr ? "fr-FR" : "en-US";
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  const [reminders, setReminders] = useState<Reminder[]>(initialReminders);
  const [adding, setAdding] = useState(initialVehicles.length === 0);
  const [busy, setBusy] = useState(false);

  const remindersByVehicle = useMemo(() => {
    const m = new Map<string, Reminder[]>();
    for (const r of reminders) {
      if (!m.has(r.vehicle_id)) m.set(r.vehicle_id, []);
      m.get(r.vehicle_id)!.push(r);
    }
    return m;
  }, [reminders]);

  async function addVehicle(form: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/garage/vehicles", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      if (res.ok) { setAdding(false); router.refresh(); window.location.reload(); }
    } finally { setBusy(false); }
  }
  async function deleteVehicle(id: string) {
    if (!confirm(fr ? "Supprimer ce véhicule et ses rappels ?" : "Delete this vehicle and its reminders?")) return;
    await fetch(`/api/garage/vehicles/${id}`, { method: "DELETE" });
    setVehicles((v) => v.filter((x) => x.id !== id));
    setReminders((r) => r.filter((x) => x.vehicle_id !== id));
  }
  async function setReminderStatus(id: string, status: string) {
    await fetch(`/api/garage/reminders/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
    });
    setReminders((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  return (
    <div className="px-5 py-6">
      {/* Header band */}
      <div
        className="relative mb-5 overflow-hidden rounded-[24px] p-5 text-white"
        style={{ backgroundImage: "radial-gradient(120% 90% at 100% 0%, rgba(255,42,42,0.35) 0%, rgba(255,42,42,0) 55%), linear-gradient(135deg,#1d2440,#0e1322)" }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "20px 20px" }} />
        <div className="relative">
          <h1 className="text-2xl font-extrabold text-white">{fr ? "Mon véhicule" : "My vehicle"}</h1>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-[#aab2c7]">{fr ? "Tes voitures, leurs rappels d'entretien, et l'anti-arnaque à portée de main." : "Your cars, their service reminders, and the anti-ripoff tools at hand."}</p>
        </div>
      </div>

      {/* Daily tools */}
      <div className="mb-6 grid grid-cols-3 gap-2.5">
        <QuickTile href="/diagnostic" icon={Stethoscope} label={fr ? "Diagnostic" : "Diagnose"} tone="red" />
        <QuickTile href="/devis" icon={ReceiptText} label={fr ? "Devis" : "Quote"} tone="orange" />
        <QuickTile href="/repair-estimate" icon={Wrench} label={fr ? "Prix" : "Price"} tone="blue" />
      </div>

      {/* Vehicles */}
      <div className="space-y-4">
        {vehicles.map((v) => {
          const rs = (remindersByVehicle.get(v.id) ?? []).filter((r) => r.status === "pending");
          const title = v.nickname || [v.make, v.model].filter(Boolean).join(" ") || (fr ? "Véhicule" : "Vehicle");
          return (
            <Card key={v.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <IconChip icon={Car} tone="red" size={46} />
                  <div>
                    <p className="flex items-center gap-1.5 font-extrabold text-[#111827]">
                      {title} {v.is_primary && <Star className="size-3.5 fill-amber-400 text-amber-400" />}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      {[v.year, v.fuel_type].filter(Boolean).join(" · ")}
                      {v.mileage != null ? ` · ${v.mileage.toLocaleString(nf)} km` : ""}
                    </p>
                    <p className="text-xs text-[#9AA3AF]">{REGION_LABEL[v.region as Region]?.[locale]} · {GARAGE_LABEL[v.garage_type as GarageType]?.[locale]}</p>
                  </div>
                </div>
                <button onClick={() => deleteVehicle(v.id)} aria-label={fr ? "Supprimer" : "Delete"} className="text-[#9AA3AF] hover:text-red-600"><Trash2 className="size-4" /></button>
              </div>

              {/* Reminders */}
              <div className="mt-3 border-t border-[#F1F2F4] pt-3">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9AA3AF]">
                  <Bell className="size-3.5" /> {fr ? "Rappels d'entretien" : "Service reminders"}
                </p>
                {rs.length === 0 ? (
                  <p className="text-sm text-[#9AA3AF]">{fr ? "Aucun rappel en attente 🎉" : "No pending reminders 🎉"}</p>
                ) : (
                  <ul className="space-y-2">
                    {rs.map((r) => (
                      <li key={r.id} className="flex items-start justify-between gap-2 rounded-2xl border border-[#edeff3] bg-gradient-to-b from-[#f8f9fb] to-[#f1f3f7] p-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#111827]">{r.title || TYPE_LABEL[locale][r.type]}</p>
                          {r.note && <p className="text-xs text-[#6B7280]">{r.note}</p>}
                          {r.due_mileage != null && <p className="text-xs text-[#9AA3AF]">≈ {fr ? "à" : "at"} {r.due_mileage.toLocaleString(nf)} km</p>}
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button onClick={() => setReminderStatus(r.id, "done")} aria-label={fr ? "Fait" : "Done"} className="flex size-8 items-center justify-center rounded-xl bg-risk-low/10 text-risk-low"><Check className="size-4" /></button>
                          <button onClick={() => setReminderStatus(r.id, "dismissed")} aria-label={fr ? "Ignorer" : "Dismiss"} className="flex size-8 items-center justify-center rounded-xl bg-[#ECEDEF] text-[#6B7280]"><X className="size-4" /></button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add vehicle */}
      {adding ? (
        <AddVehicleForm locale={locale} busy={busy} onCancel={() => setAdding(false)} onSubmit={addVehicle} canCancel={vehicles.length > 0} />
      ) : (
        <button onClick={() => setAdding(true)} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#c7ccd6] bg-white/60 font-bold text-[#6B7280]">
          <Plus className="size-5" /> {fr ? "Ajouter un véhicule" : "Add a vehicle"}
        </button>
      )}
    </div>
  );
}

function QuickTile({ href, icon, label, tone }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string; tone: "red" | "orange" | "blue" }) {
  return (
    <Link href={href}>
      <Card className="flex flex-col items-center gap-2 py-3.5 text-xs font-bold text-[#111827] transition-transform active:scale-[0.98]">
        <IconChip icon={icon} tone={tone} size={38} /> {label}
      </Card>
    </Link>
  );
}

function AddVehicleForm({
  locale, busy, onCancel, onSubmit, canCancel,
}: {
  locale: Locale; busy: boolean; onCancel: () => void; canCancel: boolean;
  onSubmit: (form: Record<string, unknown>) => void;
}) {
  const fr = locale === "fr";
  const [f, setF] = useState({
    nickname: "", make: "", model: "", year: "", fuel_type: "",
    mileage: "", region: "ville", garage_type: "independant", is_primary: false,
    vin: "", plate: "",
  });
  const set = (k: string, v: unknown) => setF((s) => ({ ...s, [k]: v }));

  return (
    <Card className="mt-4 space-y-3 p-4">
      <p className="font-extrabold text-[#111827]">{fr ? "Nouveau véhicule" : "New vehicle"}</p>
      <VehicleIdentifier
        onResolved={(v) =>
          setF((s) => ({
            ...s,
            make: v.make ?? s.make,
            model: v.model ?? s.model,
            year: v.year ? String(v.year) : s.year,
            fuel_type: v.fuelType ?? s.fuel_type,
            vin: v.vin ?? s.vin,
            plate: v.plate ?? s.plate,
          }))
        }
      />
      <input className={fieldClass} placeholder={fr ? "Surnom (ex. « Ma Clio »)" : "Nickname (e.g. \u201cMy Clio\u201d)"} value={f.nickname} onChange={(e) => set("nickname", e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <input className={fieldClass} placeholder={fr ? "Marque" : "Make"} value={f.make} onChange={(e) => set("make", e.target.value)} />
        <input className={fieldClass} placeholder={fr ? "Modèle" : "Model"} value={f.model} onChange={(e) => set("model", e.target.value)} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <input className={fieldClass} placeholder={fr ? "Année" : "Year"} inputMode="numeric" value={f.year} onChange={(e) => set("year", e.target.value)} />
        <input className={fieldClass} placeholder={fr ? "Km" : "Miles"} inputMode="numeric" value={f.mileage} onChange={(e) => set("mileage", e.target.value)} />
        <select className={fieldClass} value={f.fuel_type} onChange={(e) => set("fuel_type", e.target.value)}>
          <option value="">{fr ? "Carburant" : "Fuel"}</option>
          {(fr
            ? [["essence", "Essence"], ["diesel", "Diesel"], ["hybride", "Hybride"], ["electrique", "Électrique"], ["gpl", "GPL"]]
            : [["gasoline", "Gasoline"], ["diesel", "Diesel"], ["hybrid", "Hybrid"], ["electric", "Electric"], ["lpg", "LPG"]]
          ).map(([val, lab]) => <option key={val} value={val}>{lab}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select className={fieldClass} value={f.region} onChange={(e) => set("region", e.target.value)}>
          {(Object.keys(REGION_LABEL) as Region[]).map((k) => <option key={k} value={k}>{REGION_LABEL[k][locale]}</option>)}
        </select>
        <select className={fieldClass} value={f.garage_type} onChange={(e) => set("garage_type", e.target.value)}>
          {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => <option key={k} value={k}>{GARAGE_LABEL[k][locale]}</option>)}
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm text-[#374151]">
        <input type="checkbox" checked={f.is_primary} onChange={(e) => set("is_primary", e.target.checked)} /> {fr ? "Véhicule principal" : "Primary vehicle"}
      </label>
      <div className="flex gap-2">
        <GradientButton tone="red" disabled={busy} onClick={() => onSubmit(f)} className="h-12 flex-1">
          {busy ? (fr ? "Ajout…" : "Adding…") : (fr ? "Enregistrer" : "Save")}
        </GradientButton>
        {canCancel && <button onClick={onCancel} className="h-12 rounded-2xl border border-[#E5E7EB] bg-white px-4 font-bold text-[#6B7280]">{fr ? "Annuler" : "Cancel"}</button>}
      </div>
    </Card>
  );
}
