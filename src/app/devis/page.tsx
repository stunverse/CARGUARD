"use client";

import { useRef, useState } from "react";
import { ReceiptText, Upload, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { REGION_LABEL, GARAGE_LABEL, type Region, type GarageType } from "@/lib/repair/constants";
import { DailyToolGate } from "@/components/daily-tool-gate";
import { Screen, Hero, Sheet, Card, GradientButton, fieldClass } from "@/components/yuka/kit";
import { VehicleIdentifier } from "@/components/yuka/vehicle-identifier";

interface Line {
  label: string;
  type: "piece" | "main_oeuvre" | "autre";
  quoted: number;
  fairLow: number | null;
  fairHigh: number | null;
  verdict: "ok" | "eleve" | "abusif";
  comment: string | null;
}
interface Analysis {
  totalQuoted: number;
  totalFairLow: number;
  totalFairHigh: number;
  verdict: "fair" | "overpriced" | "abusive";
  summary: string;
  items: Line[];
  toContest: string[];
  disclaimer: string;
}

const eur = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

const VERDICT: Record<string, { t: string; color: string; icon: "ok" | "warn" }> = {
  fair: { t: "Devis correct", color: "#17c964", icon: "ok" },
  overpriced: { t: "Devis surévalué", color: "#ff9f1a", icon: "warn" },
  abusive: { t: "Devis abusif", color: "#e5114e", icon: "warn" },
};
const LINE_COLOR: Record<string, string> = { ok: "text-[#111827]", eleve: "text-amber-600", abusif: "text-[#e5114e]" };
const LINE_DOT: Record<string, string> = { ok: "#17c964", eleve: "#ff9f1a", abusif: "#e5114e" };

async function fileToB64(f: File): Promise<string> {
  return new Promise((res) => {
    const r = new FileReader();
    r.onloadend = () => res(String(r.result).split(",")[1] || "");
    r.readAsDataURL(f);
  });
}

export default function DevisPage() {
  return (
    <DailyToolGate>
      <DevisInner />
    </DailyToolGate>
  );
}

function DevisInner() {
  const [make, setMake] = useState("Renault");
  const [model, setModel] = useState("Clio");
  const [year, setYear] = useState("2016");
  const [region, setRegion] = useState<Region>("ville");
  const [garageType, setGarageType] = useState<GarageType>("independant");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setLoading(true);
    setError(null);
    setAnalysis(null);
    try {
      const res = await fetch("/api/devis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          base64: await fileToB64(f), mimeType: f.type || "image/jpeg",
          make, model, year: year || null, region, garageType, locale: "fr",
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Erreur.");
      setAnalysis(d.analysis);
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Erreur.");
    } finally {
      setLoading(false);
    }
  }

  const v = analysis ? VERDICT[analysis.verdict] : null;
  const overcharge = analysis ? Math.max(0, analysis.totalQuoted - analysis.totalFairHigh) : 0;

  return (
    <Screen>
      <Hero
        glow="#ff9f1a"
        badge={{ icon: ReceiptText, label: "Vérificateur de devis" }}
        title={<>On te surfacture&nbsp;?</>}
        subtitle="Photographie le devis du garage — l'IA le décortique ligne par ligne."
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
        <Card className="mb-4 space-y-2 p-4">
          <div className="grid grid-cols-3 gap-2">
            <input className={fieldClass} placeholder="Marque" value={make} onChange={(e) => setMake(e.target.value)} />
            <input className={fieldClass} placeholder="Modèle" value={model} onChange={(e) => setModel(e.target.value)} />
            <input className={fieldClass} placeholder="Année" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select className={fieldClass} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
              {(Object.keys(REGION_LABEL) as Region[]).map((k) => <option key={k} value={k}>{REGION_LABEL[k].fr}</option>)}
            </select>
            <select className={fieldClass} value={garageType} onChange={(e) => setGarageType(e.target.value as GarageType)}>
              {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => <option key={k} value={k}>{GARAGE_LABEL[k].fr}</option>)}
            </select>
          </div>
        </Card>

        <input ref={ref} type="file" accept="image/*,application/pdf" hidden onChange={onFile} />
        <GradientButton tone="red" onClick={() => ref.current?.click()} disabled={loading}>
          {loading ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
          {loading ? "Analyse du devis…" : "Analyser mon devis (photo / PDF)"}
        </GradientButton>
        {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}

        {analysis && v && (
          <div className="mt-5 space-y-3">
            {/* Verdict — dark glow card */}
            <div
              className="relative overflow-hidden rounded-[26px] p-5 text-center text-white"
              style={{ backgroundImage: `radial-gradient(120% 90% at 50% 0%, ${v.color}44 0%, ${v.color}00 60%), linear-gradient(165deg,#1d2440,#0e1322)` }}
            >
              <span className="inline-flex size-14 items-center justify-center rounded-2xl" style={{ background: `${v.color}26`, border: `1px solid ${v.color}66` }}>
                {v.icon === "ok" ? <ShieldCheck className="size-7" style={{ color: v.color }} /> : <ShieldAlert className="size-7" style={{ color: v.color }} />}
              </span>
              <p className="mt-3 text-2xl font-extrabold" style={{ color: v.color }}>{v.t}</p>
              <p className="mx-auto mt-1 max-w-xs text-sm text-[#c3c9d6]">{analysis.summary}</p>
              <div className="mt-4 flex items-stretch gap-2 text-left">
                <div className="flex-1 rounded-2xl bg-white/5 p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#9aa3c0]">Devis</p>
                  <p className="font-display text-lg font-extrabold text-white">{eur(analysis.totalQuoted)}</p>
                </div>
                <div className="flex-1 rounded-2xl bg-white/5 p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#9aa3c0]">Prix juste</p>
                  <p className="font-display text-lg font-extrabold text-white">{eur(analysis.totalFairLow)}–{eur(analysis.totalFairHigh)}</p>
                </div>
              </div>
              {overcharge > 0 && (
                <p className="mt-3 inline-block rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: `${v.color}26`, color: v.color }}>
                  ≈ {eur(overcharge)} au-dessus du prix juste
                </p>
              )}
            </div>

            {/* Lines */}
            <Card className="overflow-hidden">
              {analysis.items.map((it, i) => (
                <div key={i} className="flex items-start gap-3 border-b border-[#F1F2F4] p-3.5 last:border-0">
                  <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: LINE_DOT[it.verdict] }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={"text-sm font-bold " + LINE_COLOR[it.verdict]}>{it.label}</span>
                      <span className={"shrink-0 text-sm font-extrabold " + LINE_COLOR[it.verdict]}>{eur(it.quoted)}</span>
                    </div>
                    {(it.fairLow != null || it.comment) && (
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        {it.fairLow != null && <>Juste : {eur(it.fairLow)}–{eur(it.fairHigh ?? it.fairLow)}. </>}
                        {it.comment}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </Card>

            {analysis.toContest.length > 0 && (
              <Card className="p-4">
                <p className="mb-2 font-extrabold text-[#111827]">À contester / négocier</p>
                <ul className="space-y-1.5 text-sm text-[#374151]">
                  {analysis.toContest.map((t, i) => (
                    <li key={i} className="flex gap-2"><span className="text-[#e5114e]">•</span>{t}</li>
                  ))}
                </ul>
              </Card>
            )}

            <p className="px-1 text-[11px] leading-relaxed text-[#9AA3AF]">{analysis.disclaimer}</p>
          </div>
        )}
      </Sheet>
    </Screen>
  );
}
