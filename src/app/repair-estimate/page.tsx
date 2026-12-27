"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Wrench, ShieldAlert, Loader2, ReceiptText, Stethoscope } from "lucide-react";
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
import { ResultSkeleton } from "@/components/yuka/motion";
import { SourceBadge } from "@/components/yuka/explain";
import { ResultShareBar, type ShareReport } from "@/components/yuka/share-bar";
import { NextSteps } from "@/components/yuka/next-steps";
import { loadVehicle, saveVehicle } from "@/lib/vehicle-memory";
import { hapticSuccess } from "@/lib/haptic";
import { useI18n } from "@/components/i18n-provider";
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

type Lang = "en" | "fr";
const money = (n: number, locale: Lang) =>
  new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US", {
    style: "currency",
    currency: locale === "fr" ? "EUR" : "USD",
    maximumFractionDigits: 0,
  }).format(n);

export default function RepairEstimatePage() {
  return (
    <DailyToolGate>
      <RepairEstimateInner />
    </DailyToolGate>
  );
}

function RepairEstimateInner() {
  const { locale } = useI18n();
  const fr = locale === "fr";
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
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loading || est) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading, est]);

  // Prefill with the last vehicle the user worked on (carries across tools).
  useEffect(() => {
    const v = loadVehicle();
    if (v.make) setMake(v.make);
    if (v.model) setModel(v.model);
    if (v.year) setYear(v.year);
  }, []);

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
    saveVehicle({ make, model, year });
    try {
      const res = await fetch("/api/repair/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          make, model, year: year || null,
          operationCode: problemText.trim() ? undefined : operationCode,
          problemText: problemText.trim() || undefined,
          region, garageType, locale,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? (fr ? "Erreur d'estimation." : "Estimate error."));
      setEst(d.estimate);
      hapticSuccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : fr ? "Erreur." : "Error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Hero
        glow="#5b8cff"
        badge={{ icon: Wrench, label: fr ? "Prix réparation" : "Repair price" }}
        title={fr ? <>Combien doit coûter<br />ta réparation&nbsp;?</> : <>What should your<br />repair really cost?</>}
        subtitle={fr ? "Pièce + main-d'œuvre pour ton modèle exact — pour ne jamais te faire arnaquer." : "Parts + labor for your exact model — so you never get ripped off."}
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
            <input className={fieldClass} placeholder={fr ? "Marque" : "Make"} value={make} onChange={(e) => setMake(e.target.value)} />
            <input className={fieldClass} placeholder={fr ? "Modèle" : "Model"} value={model} onChange={(e) => setModel(e.target.value)} />
            <input className={fieldClass} placeholder={fr ? "Année" : "Year"} inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#6B7280]">{fr ? "Réparation" : "Repair"}</label>
            <select className={fieldClass} value={operationCode} onChange={(e) => setOperationCode(e.target.value)} disabled={!!problemText.trim()}>
              {grouped.map(([cat, ops]) => (
                <optgroup key={cat} label={REPAIR_CATEGORY_LABEL[cat][locale]}>
                  {ops.map((o) => (
                    <option key={o.code} value={o.code}>{o.label[locale]}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#6B7280]">{fr ? "… ou décris un autre problème (IA)" : "… or describe another problem (AI)"}</label>
            <input className={fieldClass} placeholder={fr ? "ex. « ma voiture chauffe et fume blanc »" : 'e.g. "my car overheats and blows white smoke"'} value={problemText} onChange={(e) => setProblemText(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select className={fieldClass} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
              {(Object.keys(REGION_LABEL) as Region[]).map((k) => (
                <option key={k} value={k}>{REGION_LABEL[k][locale]}</option>
              ))}
            </select>
            <select className={fieldClass} value={garageType} onChange={(e) => setGarageType(e.target.value as GarageType)}>
              {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => (
                <option key={k} value={k}>{GARAGE_LABEL[k][locale]}</option>
              ))}
            </select>
          </div>

          <GradientButton tone="red" onClick={run} disabled={loading}>
            {loading ? <Loader2 className="size-5 animate-spin" /> : <Wrench className="size-5" />}
            {loading ? (fr ? "Calcul…" : "Calculating…") : (fr ? "Estimer le prix" : "Estimate the price")}
          </GradientButton>
          {error && <p className="text-center text-sm text-red-600">{error}</p>}
        </Card>

        {/* Result */}
        <div ref={resultRef} className="scroll-mt-4">
        {loading && !est && (
          <div className="mt-5 cg-fade"><ResultSkeleton rows={2} /></div>
        )}
        {est && (
          <Card className="cg-rise mt-5 overflow-hidden">
            <div className="flex items-center gap-3 p-4">
              <IconChip icon={Wrench} tone="blue" />
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">{est.categoryLabel}</p>
                <h2 className="truncate text-lg font-extrabold text-[#111827]">{est.operation}</h2>
                <p className="truncate text-xs text-[#6B7280]">{est.vehicleLabel} · {VEHICLE_CLASS_LABEL[est.vehicleClass][locale]}</p>
                <div className="mt-1.5"><SourceBadge kind="estimate" value={est.source} locale={locale} /></div>
              </div>
            </div>

            <div className="px-4 pb-4">
              <div className="rounded-2xl border border-[#edeff3] bg-gradient-to-b from-[#f8f9fb] to-[#f1f3f7] p-4 text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">{fr ? "Prix juste estimé" : "Fair price estimate"}</p>
                <p className="mt-1 text-[32px] font-extrabold leading-none text-[#111827]">{money(est.total.low, locale)} – {money(est.total.high, locale)}</p>
              </div>

              <dl className="mt-4 space-y-2.5 text-sm">
                <Row label={fr ? "Pièce (adaptable)" : "Part (aftermarket)"} value={`${money(est.part.aftermarket[0], locale)} – ${money(est.part.aftermarket[1], locale)}`} />
                <Row label={fr ? "Pièce (origine)" : "Part (OEM)"} value={`${money(est.part.oem[0], locale)} – ${money(est.part.oem[1], locale)}`} muted />
                <Row label={fr ? "Main-d'œuvre" : "Labor"} value={`${est.labor.hours} h × ${money(est.labor.rate, locale)}/h = ${money(est.labor.cost, locale)}`} />
              </dl>

              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-50 to-[#fff8ec] p-3.5">
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />
                <p className="text-sm text-amber-900">
                  {fr ? <>Au-dessus de <strong>{money(est.overchargeThreshold, locale)}</strong>, demande un devis détaillé et compare — c&apos;est le seuil de vigilance.</> : <>Above <strong>{money(est.overchargeThreshold, locale)}</strong>, ask for an itemized quote and compare — that&apos;s the watch threshold.</>}
                </p>
              </div>

              <PartsFinder
                className="mt-4"
                vehicle={{ make, model, year }}
                part={est.part}
                terms={est.source === "ai" ? { en: est.operation, fr: est.operation } : (termsForOperation(operationCode) ?? { en: est.operation, fr: est.operation })}
              />

              {est.note && <p className="mt-3 text-xs text-[#6B7280]">ℹ️ {est.note}</p>}

              {(() => {
                const rep: ShareReport = {
                  title: `${est.operation} — ${est.vehicleLabel}`,
                  summary: fr
                    ? `Prix juste estimé : ${money(est.total.low, locale)} – ${money(est.total.high, locale)}.`
                    : `Fair price estimate: ${money(est.total.low, locale)} – ${money(est.total.high, locale)}.`,
                  rows: [
                    { label: fr ? "Prix juste estimé" : "Fair price estimate", value: `${money(est.total.low, locale)} – ${money(est.total.high, locale)}` },
                    { label: fr ? "Pièce (adaptable)" : "Part (aftermarket)", value: `${money(est.part.aftermarket[0], locale)} – ${money(est.part.aftermarket[1], locale)}` },
                    { label: fr ? "Pièce (origine)" : "Part (OEM)", value: `${money(est.part.oem[0], locale)} – ${money(est.part.oem[1], locale)}` },
                    { label: fr ? "Main-d'œuvre" : "Labor", value: `${est.labor.hours} h × ${money(est.labor.rate, locale)}/h = ${money(est.labor.cost, locale)}` },
                    { label: fr ? "Seuil de vigilance" : "Watch threshold", value: money(est.overchargeThreshold, locale) },
                  ],
                  disclaimer: est.disclaimer,
                };
                return <div className="mt-4"><ResultShareBar report={rep} locale={locale} /></div>;
              })()}

              <div className="mt-4">
                <NextSteps
                  locale={locale}
                  items={[
                    { href: "/devis", icon: ReceiptText, title: fr ? "J'ai un devis ? Vérifie-le" : "Got a quote? Check it", desc: fr ? "Compare ce devis à ce juste prix." : "Compare that quote to this fair price." },
                    { href: "/diagnostic", icon: Stethoscope, title: fr ? "Un bruit, un voyant ? Diagnostique" : "A noise or warning light? Diagnose it", desc: fr ? "Identifie la panne avant de réparer." : "Identify the fault before repairing." },
                  ]}
                />
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-[#9AA3AF]">{est.disclaimer}</p>
            </div>
          </Card>
        )}
        </div>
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
