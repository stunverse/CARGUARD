"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Car, Plus, Trash2, Check, X, Stethoscope, ReceiptText, Wrench, Bell, Star,
} from "lucide-react";
import { REGION_LABEL, GARAGE_LABEL, type Region, type GarageType } from "@/lib/repair/constants";

interface Vehicle {
  id: string; nickname: string | null; make: string | null; model: string | null;
  year: number | null; fuel_type: string | null; mileage: number | null;
  region: string; garage_type: string; is_primary: boolean;
}
interface Reminder {
  id: string; vehicle_id: string; type: string; title: string | null;
  due_date: string | null; due_mileage: number | null; status: string; note: string | null;
}

const TYPE_LABEL: Record<string, string> = {
  ct: "Contrôle technique", vidange: "Vidange", distribution: "Distribution",
  freins: "Freins", pneus: "Pneus", revision: "Révision", assurance: "Assurance", autre: "Autre",
};

export function GarageClient({
  initialVehicles, initialReminders,
}: {
  initialVehicles: Vehicle[]; initialReminders: Reminder[]; userEmail: string;
}) {
  const router = useRouter();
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
    if (!confirm("Supprimer ce véhicule et ses rappels ?")) return;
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
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold text-[#111827]">Mon véhicule</h1>
        <p className="text-sm text-[#6B7280]">Tes voitures, leurs rappels d'entretien, et l'anti-arnaque à portée de main.</p>
      </div>

      {/* Daily tools */}
      <div className="mb-6 grid grid-cols-3 gap-2">
        <QuickTile href="/diagnostic" icon={Stethoscope} label="Diagnostic" />
        <QuickTile href="/devis" icon={ReceiptText} label="Devis" />
        <QuickTile href="/repair-estimate" icon={Wrench} label="Prix" />
      </div>

      {/* Vehicles */}
      <div className="space-y-4">
        {vehicles.map((v) => {
          const rs = (remindersByVehicle.get(v.id) ?? []).filter((r) => r.status === "pending");
          const title = v.nickname || [v.make, v.model].filter(Boolean).join(" ") || "Véhicule";
          return (
            <div key={v.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-[rgba(229,9,20,0.08)] text-[#E50914]"><Car className="size-6" /></span>
                  <div>
                    <p className="flex items-center gap-1.5 font-extrabold text-[#111827]">
                      {title} {v.is_primary && <Star className="size-3.5 fill-amber-400 text-amber-400" />}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      {[v.year, v.fuel_type].filter(Boolean).join(" · ")}
                      {v.mileage != null ? ` · ${v.mileage.toLocaleString("fr-FR")} km` : ""}
                    </p>
                    <p className="text-xs text-[#9AA3AF]">{REGION_LABEL[v.region as Region]?.fr} · {GARAGE_LABEL[v.garage_type as GarageType]?.fr}</p>
                  </div>
                </div>
                <button onClick={() => deleteVehicle(v.id)} aria-label="Supprimer" className="text-[#9AA3AF] hover:text-red-600"><Trash2 className="size-4" /></button>
              </div>

              {/* Reminders */}
              <div className="mt-3 border-t border-[#F1F2F4] pt-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#9AA3AF]">
                  <Bell className="size-3.5" /> Rappels d'entretien
                </p>
                {rs.length === 0 ? (
                  <p className="text-sm text-[#9AA3AF]">Aucun rappel en attente 🎉</p>
                ) : (
                  <ul className="space-y-2">
                    {rs.map((r) => (
                      <li key={r.id} className="flex items-start justify-between gap-2 rounded-xl bg-[#F7F8FA] p-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#111827]">{r.title || TYPE_LABEL[r.type]}</p>
                          {r.note && <p className="text-xs text-[#6B7280]">{r.note}</p>}
                          {r.due_mileage != null && <p className="text-xs text-[#9AA3AF]">≈ à {r.due_mileage.toLocaleString("fr-FR")} km</p>}
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button onClick={() => setReminderStatus(r.id, "done")} aria-label="Fait" className="flex size-8 items-center justify-center rounded-lg bg-risk-low/10 text-risk-low"><Check className="size-4" /></button>
                          <button onClick={() => setReminderStatus(r.id, "dismissed")} aria-label="Ignorer" className="flex size-8 items-center justify-center rounded-lg bg-[#ECEDEF] text-[#6B7280]"><X className="size-4" /></button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add vehicle */}
      {adding ? (
        <AddVehicleForm busy={busy} onCancel={() => setAdding(false)} onSubmit={addVehicle} canCancel={vehicles.length > 0} />
      ) : (
        <button onClick={() => setAdding(true)} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D1D5DB] font-semibold text-[#6B7280]">
          <Plus className="size-5" /> Ajouter un véhicule
        </button>
      )}
    </div>
  );
}

function QuickTile({ href, icon: Icon, label }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <Link href={href} className="flex flex-col items-center gap-1 rounded-2xl border border-[#E5E7EB] bg-white py-3 text-xs font-semibold text-[#111827] hover:bg-secondary">
      <Icon className="size-5 text-[#E50914]" /> {label}
    </Link>
  );
}

function AddVehicleForm({
  busy, onCancel, onSubmit, canCancel,
}: {
  busy: boolean; onCancel: () => void; canCancel: boolean;
  onSubmit: (form: Record<string, unknown>) => void;
}) {
  const [f, setF] = useState({
    nickname: "", make: "", model: "", year: "", fuel_type: "",
    mileage: "", region: "ville", garage_type: "independant", is_primary: false,
  });
  const field = "h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-base";
  const set = (k: string, v: unknown) => setF((s) => ({ ...s, [k]: v }));

  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
      <p className="font-bold text-[#111827]">Nouveau véhicule</p>
      <input className={field} placeholder="Surnom (ex. « Ma Clio »)" value={f.nickname} onChange={(e) => set("nickname", e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <input className={field} placeholder="Marque" value={f.make} onChange={(e) => set("make", e.target.value)} />
        <input className={field} placeholder="Modèle" value={f.model} onChange={(e) => set("model", e.target.value)} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <input className={field} placeholder="Année" inputMode="numeric" value={f.year} onChange={(e) => set("year", e.target.value)} />
        <input className={field} placeholder="Km" inputMode="numeric" value={f.mileage} onChange={(e) => set("mileage", e.target.value)} />
        <select className={field} value={f.fuel_type} onChange={(e) => set("fuel_type", e.target.value)}>
          <option value="">Carburant</option>
          <option value="essence">Essence</option>
          <option value="diesel">Diesel</option>
          <option value="hybride">Hybride</option>
          <option value="electrique">Électrique</option>
          <option value="gpl">GPL</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select className={field} value={f.region} onChange={(e) => set("region", e.target.value)}>
          {(Object.keys(REGION_LABEL) as Region[]).map((k) => <option key={k} value={k}>{REGION_LABEL[k].fr}</option>)}
        </select>
        <select className={field} value={f.garage_type} onChange={(e) => set("garage_type", e.target.value)}>
          {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => <option key={k} value={k}>{GARAGE_LABEL[k].fr}</option>)}
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm text-[#374151]">
        <input type="checkbox" checked={f.is_primary} onChange={(e) => set("is_primary", e.target.checked)} /> Véhicule principal
      </label>
      <div className="flex gap-2">
        <button disabled={busy} onClick={() => onSubmit(f)} className="flex h-11 flex-1 items-center justify-center rounded-xl font-semibold text-white disabled:opacity-60" style={{ backgroundImage: "linear-gradient(90deg,#FF2A2A,#E50914)" }}>
          {busy ? "Ajout…" : "Enregistrer"}
        </button>
        {canCancel && <button onClick={onCancel} className="h-11 rounded-xl border border-[#E5E7EB] px-4 font-semibold text-[#6B7280]">Annuler</button>}
      </div>
    </div>
  );
}
