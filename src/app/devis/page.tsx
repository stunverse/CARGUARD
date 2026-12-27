"use client";

import { useRef, useState } from "react";
import { ReceiptText, Upload, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { REGION_LABEL, GARAGE_LABEL, type Region, type GarageType } from "@/lib/repair/constants";
import { DailyToolGate } from "@/components/daily-tool-gate";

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

const VERDICT: Record<string, { t: string; bg: string; fg: string; icon: "ok" | "warn" }> = {
  fair: { t: "Devis correct", bg: "bg-risk-low/10 border-risk-low/40", fg: "text-risk-low", icon: "ok" },
  overpriced: { t: "Devis surévalué", bg: "bg-amber-50 border-amber-300", fg: "text-amber-700", icon: "warn" },
  abusive: { t: "Devis abusif", bg: "bg-red-50 border-red-300", fg: "text-red-700", icon: "warn" },
};
const LINE_COLOR: Record<string, string> = { ok: "text-[#111827]", eleve: "text-amber-700", abusif: "text-red-600" };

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
  const field = "h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-base";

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

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <div className="mx-auto w-full max-w-xl px-5 py-8">
        <div className="mb-5 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(229,9,20,0.08)] px-3 py-1 text-xs font-semibold text-[#E50914]">
            <ReceiptText className="size-3.5" /> Vérificateur de devis
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#111827]">On te surfacture&nbsp;?</h1>
          <p className="mt-1 text-sm text-[#6B7280]">Photographie le devis du garage, l'IA le décortique ligne par ligne.</p>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-2">
          <input className={field} placeholder="Marque" value={make} onChange={(e) => setMake(e.target.value)} />
          <input className={field} placeholder="Modèle" value={model} onChange={(e) => setModel(e.target.value)} />
          <input className={field} placeholder="Année" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} />
        </div>
        <div className="mb-4 grid grid-cols-2 gap-2">
          <select className={field} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
            {(Object.keys(REGION_LABEL) as Region[]).map((k) => <option key={k} value={k}>{REGION_LABEL[k].fr}</option>)}
          </select>
          <select className={field} value={garageType} onChange={(e) => setGarageType(e.target.value as GarageType)}>
            {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => <option key={k} value={k}>{GARAGE_LABEL[k].fr}</option>)}
          </select>
        </div>

        <input ref={ref} type="file" accept="image/*,application/pdf" hidden onChange={onFile} />
        <button onClick={() => ref.current?.click()} disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl font-semibold text-white disabled:opacity-60"
          style={{ backgroundImage: "linear-gradient(90deg,#FF2A2A,#E50914)" }}>
          {loading ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
          {loading ? "Analyse du devis…" : "Analyser mon devis (photo / PDF)"}
        </button>
        {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}

        {analysis && v && (
          <div className="mt-5 space-y-3">
            <div className={"flex items-start gap-3 rounded-2xl border p-4 " + v.bg}>
              {v.icon === "ok" ? <ShieldCheck className={"mt-0.5 size-6 shrink-0 " + v.fg} /> : <ShieldAlert className={"mt-0.5 size-6 shrink-0 " + v.fg} />}
              <div>
                <p className={"text-lg font-extrabold " + v.fg}>{v.t}</p>
                <p className="text-sm text-[#374151]">{analysis.summary}</p>
                <p className="mt-2 text-sm">
                  Devis : <strong>{eur(analysis.totalQuoted)}</strong> · Prix juste : {eur(analysis.totalFairLow)} – {eur(analysis.totalFairHigh)}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
              {analysis.items.map((it, i) => (
                <div key={i} className="border-b border-[#F1F2F4] p-3 last:border-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={"text-sm font-semibold " + LINE_COLOR[it.verdict]}>{it.label}</span>
                    <span className={"shrink-0 text-sm font-bold " + LINE_COLOR[it.verdict]}>{eur(it.quoted)}</span>
                  </div>
                  {(it.fairLow != null || it.comment) && (
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      {it.fairLow != null && <>Juste : {eur(it.fairLow)}–{eur(it.fairHigh ?? it.fairLow)}. </>}
                      {it.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {analysis.toContest.length > 0 && (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                <p className="mb-2 text-sm font-bold text-[#111827]">À contester / négocier</p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-[#374151]">
                  {analysis.toContest.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
            )}

            <p className="px-1 text-[11px] leading-relaxed text-[#9AA3AF]">{analysis.disclaimer}</p>
          </div>
        )}
      </div>
    </div>
  );
}
