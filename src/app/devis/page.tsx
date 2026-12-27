"use client";

import { useEffect, useRef, useState } from "react";
import { ReceiptText, Upload, Loader2, ShieldAlert, ShieldCheck, Wrench, Stethoscope } from "lucide-react";
import { REGION_LABEL, GARAGE_LABEL, type Region, type GarageType } from "@/lib/repair/constants";
import { DailyToolGate } from "@/components/daily-tool-gate";
import { Screen, Hero, Sheet, Card, GradientButton, fieldClass } from "@/components/yuka/kit";
import { ResultSkeleton } from "@/components/yuka/motion";
import { ResultShareBar, type ShareReport } from "@/components/yuka/share-bar";
import { NextSteps } from "@/components/yuka/next-steps";
import { loadVehicle, saveVehicle } from "@/lib/vehicle-memory";
import { hapticSuccess } from "@/lib/haptic";
import { useI18n } from "@/components/i18n-provider";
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

type Lang = "en" | "fr";
const money = (n: number, locale: Lang) =>
  new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US", {
    style: "currency",
    currency: locale === "fr" ? "EUR" : "USD",
    maximumFractionDigits: 0,
  }).format(n);

const VERDICT: Record<Lang, Record<string, { t: string; color: string; icon: "ok" | "warn" }>> = {
  fr: {
    fair: { t: "Devis correct", color: "#17c964", icon: "ok" },
    overpriced: { t: "Devis surévalué", color: "#ff9f1a", icon: "warn" },
    abusive: { t: "Devis abusif", color: "#e5114e", icon: "warn" },
  },
  en: {
    fair: { t: "Fair quote", color: "#17c964", icon: "ok" },
    overpriced: { t: "Overpriced quote", color: "#ff9f1a", icon: "warn" },
    abusive: { t: "Abusive quote", color: "#e5114e", icon: "warn" },
  },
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
  const { locale } = useI18n();
  const fr = locale === "fr";
  const [make, setMake] = useState("Renault");
  const [model, setModel] = useState("Clio");
  const [year, setYear] = useState("2016");
  const [region, setRegion] = useState<Region>("ville");
  const [garageType, setGarageType] = useState<GarageType>("independant");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loading || analysis) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading, analysis]);

  // Prefill with the last vehicle the user worked on (carries across tools).
  useEffect(() => {
    const v = loadVehicle();
    if (v.make) setMake(v.make);
    if (v.model) setModel(v.model);
    if (v.year) setYear(v.year);
  }, []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setLoading(true);
    setError(null);
    setAnalysis(null);
    saveVehicle({ make, model, year });
    try {
      const res = await fetch("/api/devis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          base64: await fileToB64(f), mimeType: f.type || "image/jpeg",
          make, model, year: year || null, region, garageType, locale,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? (fr ? "Erreur." : "Error."));
      setAnalysis(d.analysis);
      hapticSuccess();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : fr ? "Erreur." : "Error.");
    } finally {
      setLoading(false);
    }
  }

  const v = analysis ? VERDICT[locale][analysis.verdict] : null;
  const overcharge = analysis ? Math.max(0, analysis.totalQuoted - analysis.totalFairHigh) : 0;

  return (
    <Screen>
      <Hero
        glow="#ff9f1a"
        badge={{ icon: ReceiptText, label: fr ? "Vérificateur de devis" : "Quote checker" }}
        title={fr ? <>On te surfacture&nbsp;?</> : <>Being overcharged?</>}
        subtitle={fr ? "Photographie le devis du garage — l'IA le décortique ligne par ligne." : "Snap the garage quote — AI breaks it down line by line."}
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
            <input className={fieldClass} placeholder={fr ? "Marque" : "Make"} value={make} onChange={(e) => setMake(e.target.value)} />
            <input className={fieldClass} placeholder={fr ? "Modèle" : "Model"} value={model} onChange={(e) => setModel(e.target.value)} />
            <input className={fieldClass} placeholder={fr ? "Année" : "Year"} inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select className={fieldClass} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
              {(Object.keys(REGION_LABEL) as Region[]).map((k) => <option key={k} value={k}>{REGION_LABEL[k][locale]}</option>)}
            </select>
            <select className={fieldClass} value={garageType} onChange={(e) => setGarageType(e.target.value as GarageType)}>
              {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => <option key={k} value={k}>{GARAGE_LABEL[k][locale]}</option>)}
            </select>
          </div>
        </Card>

        <input ref={ref} type="file" accept="image/*,application/pdf" hidden onChange={onFile} />
        <GradientButton tone="red" onClick={() => ref.current?.click()} disabled={loading}>
          {loading ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
          {loading ? (fr ? "Analyse du devis…" : "Analyzing quote…") : (fr ? "Analyser mon devis (photo / PDF)" : "Analyze my quote (photo / PDF)")}
        </GradientButton>
        {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}

        <div ref={resultRef} className="scroll-mt-4">
        {loading && !analysis && (
          <div className="mt-5 cg-fade"><ResultSkeleton rows={3} /></div>
        )}

        {analysis && v && (
          <div className="mt-5 space-y-3">
            {/* Verdict — dark glow card */}
            <div
              className="cg-rise relative overflow-hidden rounded-[26px] p-5 text-center text-white"
              style={{ backgroundImage: `radial-gradient(120% 90% at 50% 0%, ${v.color}44 0%, ${v.color}00 60%), linear-gradient(165deg,#1d2440,#0e1322)` }}
            >
              <span className="inline-flex size-14 items-center justify-center rounded-2xl" style={{ background: `${v.color}26`, border: `1px solid ${v.color}66` }}>
                {v.icon === "ok" ? <ShieldCheck className="size-7" style={{ color: v.color }} /> : <ShieldAlert className="size-7" style={{ color: v.color }} />}
              </span>
              <p className="mt-3 text-2xl font-extrabold" style={{ color: v.color }}>{v.t}</p>
              <p className="mx-auto mt-1 max-w-xs text-sm text-[#c3c9d6]">{analysis.summary}</p>
              <div className="mt-4 flex items-stretch gap-2 text-left">
                <div className="flex-1 rounded-2xl bg-white/5 p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#9aa3c0]">{fr ? "Devis" : "Quoted"}</p>
                  <p className="font-display text-lg font-extrabold text-white">{money(analysis.totalQuoted, locale)}</p>
                </div>
                <div className="flex-1 rounded-2xl bg-white/5 p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#9aa3c0]">{fr ? "Prix juste" : "Fair price"}</p>
                  <p className="font-display text-lg font-extrabold text-white">{money(analysis.totalFairLow, locale)}–{money(analysis.totalFairHigh, locale)}</p>
                </div>
              </div>
              {overcharge > 0 && (
                <p className="mt-3 inline-block rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: `${v.color}26`, color: v.color }}>
                  ≈ {money(overcharge, locale)} {fr ? "au-dessus du prix juste" : "above the fair price"}
                </p>
              )}
            </div>

            {/* Lines */}
            <Card className="cg-rise overflow-hidden" style={{ animationDelay: "80ms" }}>
              {analysis.items.map((it, i) => (
                <div key={i} className="flex items-start gap-3 border-b border-[#F1F2F4] p-3.5 last:border-0">
                  <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: LINE_DOT[it.verdict] }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={"text-sm font-bold " + LINE_COLOR[it.verdict]}>{it.label}</span>
                      <span className={"shrink-0 text-sm font-extrabold " + LINE_COLOR[it.verdict]}>{money(it.quoted, locale)}</span>
                    </div>
                    {(it.fairLow != null || it.comment) && (
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        {it.fairLow != null && <>{fr ? "Juste" : "Fair"} : {money(it.fairLow, locale)}–{money(it.fairHigh ?? it.fairLow, locale)}. </>}
                        {it.comment}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </Card>

            {analysis.toContest.length > 0 && (
              <Card className="cg-rise p-4" style={{ animationDelay: "150ms" }}>
                <p className="mb-2 font-extrabold text-[#111827]">{fr ? "À contester / négocier" : "Worth contesting / negotiating"}</p>
                <ul className="space-y-1.5 text-sm text-[#374151]">
                  {analysis.toContest.map((t, i) => (
                    <li key={i} className="flex gap-2"><span className="text-[#e5114e]">•</span>{t}</li>
                  ))}
                </ul>
              </Card>
            )}

            {(() => {
              const toneMap: Record<string, "good" | "warn" | "bad"> = { fair: "good", overpriced: "warn", abusive: "bad" };
              const flagged = analysis.items.filter((it) => it.verdict !== "ok");
              const rep: ShareReport = {
                title: fr ? "Devis vérifié par CarGuard" : "Quote checked by CarGuard",
                verdict: { label: v.t, tone: toneMap[analysis.verdict] ?? "warn" },
                summary: analysis.summary,
                rows: [
                  { label: fr ? "Total du devis" : "Quote total", value: money(analysis.totalQuoted, locale) },
                  { label: fr ? "Prix juste" : "Fair price", value: `${money(analysis.totalFairLow, locale)} – ${money(analysis.totalFairHigh, locale)}` },
                  ...(overcharge > 0 ? [{ label: fr ? "Au-dessus du prix juste" : "Above fair price", value: money(overcharge, locale) }] : []),
                ],
                bullets: [
                  ...(flagged.length
                    ? [{ heading: fr ? "Lignes à surveiller" : "Lines to watch", items: flagged.map((it) => `${it.label} — ${money(it.quoted, locale)}${it.fairLow != null ? ` (${fr ? "juste" : "fair"} ${money(it.fairLow, locale)}–${money(it.fairHigh ?? it.fairLow, locale)})` : ""}`) }]
                    : []),
                  ...(analysis.toContest.length ? [{ heading: fr ? "À contester / négocier" : "Worth contesting", items: analysis.toContest }] : []),
                ],
                disclaimer: analysis.disclaimer,
              };
              return <div className="cg-rise" style={{ animationDelay: "180ms" }}><ResultShareBar report={rep} locale={locale} /></div>;
            })()}

            <div className="cg-rise" style={{ animationDelay: "210ms" }}>
              <NextSteps
                locale={locale}
                items={[
                  { href: "/repair-estimate", icon: Wrench, title: fr ? "Estimer le juste prix d'une réparation" : "Estimate a fair repair price", desc: fr ? "Compare ligne par ligne avec le marché." : "Compare line by line with the market." },
                  { href: "/diagnostic", icon: Stethoscope, title: fr ? "Un bruit, un voyant ? Diagnostique" : "A noise or warning light? Diagnose it", desc: fr ? "Sache ce qu'elle a avant de payer." : "Know what's wrong before you pay." },
                ]}
              />
            </div>

            <p className="px-1 text-[11px] leading-relaxed text-[#9AA3AF]">{analysis.disclaimer}</p>
          </div>
        )}
        </div>
      </Sheet>
    </Screen>
  );
}
