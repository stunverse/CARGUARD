"use client";

import { useMemo, useState } from "react";
import { Wrench, ShieldAlert, Loader2 } from "lucide-react";
import {
  REPAIR_OPERATIONS,
  REPAIR_CATEGORY_LABEL,
  type RepairCategory,
} from "@/lib/repair/operations";
import {
  REGION_LABEL,
  GARAGE_LABEL,
  VEHICLE_CLASS_LABEL,
  type Region,
  type GarageType,
  type VehicleClass,
} from "@/lib/repair/constants";
import { DailyToolGate } from "@/components/daily-tool-gate";

interface Estimate {
  operation: string;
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

const eur = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export default function RepairEstimatePage() {
  return (
    <DailyToolGate>
      <RepairEstimateInner />
    </DailyToolGate>
  );
}

function RepairEstimateInner() {
  const [make, setMake] = useState("Renault");
  const [model, setModel] = useState("Clio");
  const [year, setYear] = useState("2016");
  const [operationCode, setOperationCode] = useState("embrayage");
  const [problemText, setProblemText] = useState("");
  const [region, setRegion] = useState<Region>("ville");
  const [garageType, setGarageType] = useState<GarageType>("independant");
  const [loading, setLoading] = useState(false);
  const [est, setEst] = useState<Estimate | null>(null);
  const [error, setError] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const m = new Map<RepairCategory, typeof REPAIR_OPERATIONS>();
    for (const o of REPAIR_OPERATIONS) {
      if (!m.has(o.category)) m.set(o.category, []);
      m.get(o.category)!.push(o);
    }
    return [...m.entries()];
  }, []);

  async function run() {
    setLoading(true);
    setError(null);
    setEst(null);
    try {
      const res = await fetch("/api/repair/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          make, model, year: year || null,
          operationCode: problemText.trim() ? undefined : operationCode,
          problemText: problemText.trim() || undefined,
          region, garageType, locale: "fr",
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Erreur d'estimation.");
      setEst(d.estimate);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur.");
    } finally {
      setLoading(false);
    }
  }

  const field = "h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-base";

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <div className="mx-auto w-full max-w-xl px-5 py-8">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(229,9,20,0.08)] px-3 py-1 text-xs font-semibold text-[#E50914]">
            <Wrench className="size-3.5" /> Diagnostic & prix — démo
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#111827]">Combien doit coûter ta réparation&nbsp;?</h1>
          <p className="mt-1 text-sm text-[#6B7280]">Prix pièce + main-d'œuvre pour ton modèle, pour ne pas te faire arnaquer.</p>
        </div>

        {/* Form */}
        <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="grid grid-cols-3 gap-2">
            <input className={field} placeholder="Marque" value={make} onChange={(e) => setMake(e.target.value)} />
            <input className={field} placeholder="Modèle" value={model} onChange={(e) => setModel(e.target.value)} />
            <input className={field} placeholder="Année" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">Réparation</label>
            <select className={field} value={operationCode} onChange={(e) => setOperationCode(e.target.value)} disabled={!!problemText.trim()}>
              {grouped.map(([cat, ops]) => (
                <optgroup key={cat} label={REPAIR_CATEGORY_LABEL[cat].fr}>
                  {ops.map((o) => (
                    <option key={o.code} value={o.code}>{o.label.fr}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">… ou décris un autre problème (IA)</label>
            <input className={field} placeholder="ex. « ma voiture chauffe et fume blanc »" value={problemText} onChange={(e) => setProblemText(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select className={field} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
              {(Object.keys(REGION_LABEL) as Region[]).map((k) => (
                <option key={k} value={k}>{REGION_LABEL[k].fr}</option>
              ))}
            </select>
            <select className={field} value={garageType} onChange={(e) => setGarageType(e.target.value as GarageType)}>
              {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => (
                <option key={k} value={k}>{GARAGE_LABEL[k].fr}</option>
              ))}
            </select>
          </div>

          <button
            onClick={run}
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white"
            style={{ backgroundImage: "linear-gradient(90deg,#FF2A2A,#E50914)" }}
          >
            {loading ? <Loader2 className="size-5 animate-spin" /> : <Wrench className="size-5" />}
            {loading ? "Calcul…" : "Estimer le prix"}
          </button>
          {error && <p className="text-center text-sm text-red-600">{error}</p>}
        </div>

        {/* Result */}
        {est && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
            <div className="border-b border-[#EFEFEF] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#E50914]">{est.categoryLabel}</p>
              <h2 className="text-lg font-extrabold text-[#111827]">{est.operation}</h2>
              <p className="text-sm text-[#6B7280]">{est.vehicleLabel} · {VEHICLE_CLASS_LABEL[est.vehicleClass].fr}{est.source === "ai" ? " · estimé par IA" : ""}</p>
            </div>

            <div className="p-4">
              <div className="rounded-xl bg-[#F7F8FA] p-4 text-center">
                <p className="text-xs font-medium text-[#6B7280]">Prix juste estimé</p>
                <p className="text-3xl font-extrabold text-[#111827]">{eur(est.total.low)} – {eur(est.total.high)}</p>
              </div>

              <dl className="mt-4 space-y-2 text-sm">
                <Row label="Pièce (adaptable)" value={`${eur(est.part.aftermarket[0])} – ${eur(est.part.aftermarket[1])}`} />
                <Row label="Pièce (origine)" value={`${eur(est.part.oem[0])} – ${eur(est.part.oem[1])}`} muted />
                <Row label="Main-d'œuvre" value={`${est.labor.hours} h × ${eur(est.labor.rate)}/h = ${eur(est.labor.cost)}`} />
              </dl>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 p-3">
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-600" />
                <p className="text-sm text-amber-900">
                  Au-dessus de <strong>{eur(est.overchargeThreshold)}</strong>, demande un devis détaillé et compare — c'est le seuil de vigilance.
                </p>
              </div>

              {est.note && <p className="mt-3 text-xs text-[#6B7280]">ℹ️ {est.note}</p>}
              <p className="mt-3 text-[11px] leading-relaxed text-[#9AA3AF]">{est.disclaimer}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={muted ? "text-[#9AA3AF]" : "text-[#6B7280]"}>{label}</dt>
      <dd className={muted ? "font-medium text-[#6B7280]" : "font-semibold text-[#111827]"}>{value}</dd>
    </div>
  );
}
