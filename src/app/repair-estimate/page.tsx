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
import { Screen, Hero, Sheet, Card, IconChip, GradientButton, fieldClass } from "@/components/yuka/kit";
import { VehicleIdentifier } from "@/components/yuka/vehicle-identifier";
import { PartsFinder } from "@/components/yuka/parts-finder";
import { termsForOperation } from "@/lib/parts/retailers";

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

  return (
    <Screen>
      <Hero
        glow="#5b8cff"
        badge={{ icon: Wrench, label: "Prix réparation" }}
        title={<>Combien doit coûter<br />ta réparation&nbsp;?</>}
        subtitle="Pièce + main-d'œuvre pour ton modèle exact — pour ne jamais te faire arnaquer."
      />
      <Sheet>
        <VehicleIdentifier
          className="mb-3"
          onResolved={(v) => {
            if (v.make) setMake(v.make);
            if (v.model) setModel(v.model);
            if (v.year) setYear(String(v.year));
          }}
        />
        {/* Form */}
        <Card className="space-y-3 p-4">
          <div className="grid grid-cols-3 gap-2">
            <input className={fieldClass} placeholder="Marque" value={make} onChange={(e) => setMake(e.target.value)} />
            <input className={fieldClass} placeholder="Modèle" value={model} onChange={(e) => setModel(e.target.value)} />
            <input className={fieldClass} placeholder="Année" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#6B7280]">Réparation</label>
            <select className={fieldClass} value={operationCode} onChange={(e) => setOperationCode(e.target.value)} disabled={!!problemText.trim()}>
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
            <label className="mb-1 block text-xs font-semibold text-[#6B7280]">… ou décris un autre problème (IA)</label>
            <input className={fieldClass} placeholder="ex. « ma voiture chauffe et fume blanc »" value={problemText} onChange={(e) => setProblemText(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select className={fieldClass} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
              {(Object.keys(REGION_LABEL) as Region[]).map((k) => (
                <option key={k} value={k}>{REGION_LABEL[k].fr}</option>
              ))}
            </select>
            <select className={fieldClass} value={garageType} onChange={(e) => setGarageType(e.target.value as GarageType)}>
              {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => (
                <option key={k} value={k}>{GARAGE_LABEL[k].fr}</option>
              ))}
            </select>
          </div>

          <GradientButton tone="red" onClick={run} disabled={loading}>
            {loading ? <Loader2 className="size-5 animate-spin" /> : <Wrench className="size-5" />}
            {loading ? "Calcul…" : "Estimer le prix"}
          </GradientButton>
          {error && <p className="text-center text-sm text-red-600">{error}</p>}
        </Card>

        {/* Result */}
        {est && (
          <Card className="mt-5 overflow-hidden">
            <div className="flex items-center gap-3 p-4">
              <IconChip icon={Wrench} tone="blue" />
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">{est.categoryLabel}</p>
                <h2 className="truncate text-lg font-extrabold text-[#111827]">{est.operation}</h2>
                <p className="truncate text-xs text-[#6B7280]">{est.vehicleLabel} · {VEHICLE_CLASS_LABEL[est.vehicleClass].fr}{est.source === "ai" ? " · estimé par IA" : ""}</p>
              </div>
            </div>

            <div className="px-4 pb-4">
              <div className="rounded-2xl border border-[#edeff3] bg-gradient-to-b from-[#f8f9fb] to-[#f1f3f7] p-4 text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">Prix juste estimé</p>
                <p className="mt-1 text-[32px] font-extrabold leading-none text-[#111827]">{eur(est.total.low)} – {eur(est.total.high)}</p>
              </div>

              <dl className="mt-4 space-y-2.5 text-sm">
                <Row label="Pièce (adaptable)" value={`${eur(est.part.aftermarket[0])} – ${eur(est.part.aftermarket[1])}`} />
                <Row label="Pièce (origine)" value={`${eur(est.part.oem[0])} – ${eur(est.part.oem[1])}`} muted />
                <Row label="Main-d'œuvre" value={`${est.labor.hours} h × ${eur(est.labor.rate)}/h = ${eur(est.labor.cost)}`} />
              </dl>

              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-50 to-[#fff8ec] p-3.5">
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
                <p className="text-sm text-amber-900">
                  Au-dessus de <strong>{eur(est.overchargeThreshold)}</strong>, demande un devis détaillé et compare — c'est le seuil de vigilance.
                </p>
              </div>

              <PartsFinder
                className="mt-4"
                vehicle={{ make, model, year }}
                part={est.part}
                terms={est.source === "ai" ? { en: est.operation, fr: est.operation } : (termsForOperation(operationCode) ?? { en: est.operation, fr: est.operation })}
              />

              {est.note && <p className="mt-3 text-xs text-[#6B7280]">ℹ️ {est.note}</p>}
              <p className="mt-3 text-[11px] leading-relaxed text-[#9AA3AF]">{est.disclaimer}</p>
            </div>
          </Card>
        )}
      </Sheet>
    </Screen>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={muted ? "text-[#9AA3AF]" : "text-[#6B7280]"}>{label}</dt>
      <dd className={muted ? "font-medium text-[#6B7280]" : "font-bold text-[#111827]"}>{value}</dd>
    </div>
  );
}
