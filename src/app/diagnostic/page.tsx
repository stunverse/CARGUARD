"use client";

import { useRef, useState } from "react";
import { Stethoscope, Mic, Camera, Square, Loader2 } from "lucide-react";
import { SYMPTOMS } from "@/lib/diagnosis/symptoms";
import { REGION_LABEL, GARAGE_LABEL, type Region, type GarageType } from "@/lib/repair/constants";
import { DailyToolGate } from "@/components/daily-tool-gate";
import { ScoreGauge } from "@/components/yuka/score-gauge";
import { diagnosisScore, scoreColor, severityColor } from "@/lib/ui/score";

type Mode = "symptom" | "audio" | "photo";

interface Estimate {
  total: { low: number; high: number };
  labor: { hours: number; rate: number; cost: number };
  part: { aftermarket: [number, number]; oem: [number, number] };
  overchargeThreshold: number;
}
interface Cause {
  label: string;
  likelihood: "high" | "medium" | "low";
  severity: string;
  urgency: "ok" | "soon" | "stop";
  explanation: string;
  estimate?: Estimate | null;
}
interface Result {
  summary: string;
  causes: Cause[];
  disclaimer: string;
  source: string;
}

const eur = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

const LIKELIHOOD: Record<string, string> = { high: "Très probable", medium: "Possible", low: "Moins probable" };
const URGENCY: Record<string, { t: string; c: string }> = {
  ok: { t: "🟢 Tu peux rouler prudemment", c: "text-risk-low" },
  soon: { t: "🟠 À faire rapidement", c: "text-amber-600" },
  stop: { t: "🔴 Arrête-toi, ne roule plus", c: "text-red-600" },
};

async function blobToB64(blob: Blob): Promise<string> {
  return new Promise((res) => {
    const r = new FileReader();
    r.onloadend = () => res(String(r.result).split(",")[1] || "");
    r.readAsDataURL(blob);
  });
}

export default function DiagnosticPage() {
  return (
    <DailyToolGate>
      <DiagnosticInner />
    </DailyToolGate>
  );
}

function DiagnosticInner() {
  const [mode, setMode] = useState<Mode>("symptom");
  const [make, setMake] = useState("Renault");
  const [model, setModel] = useState("Clio");
  const [year, setYear] = useState("2016");
  const [region, setRegion] = useState<Region>("ville");
  const [garageType, setGarageType] = useState<GarageType>("independant");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const photoRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);

  const field = "h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-base";

  async function send(payload: Record<string, unknown>) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ make, model, year: year || null, region, garageType, locale: "fr", ...payload }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Erreur.");
      setResult(d.result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur.");
    } finally {
      setLoading(false);
    }
  }

  async function startRec() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        send({ mode: "audio", base64: await blobToB64(blob), mimeType: "audio/webm" });
      };
      mediaRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setError("Micro indisponible — importe un fichier audio.");
    }
  }
  function stopRec() {
    mediaRef.current?.stop();
    setRecording(false);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>, kind: Mode) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    send({ mode: kind, base64: await blobToB64(f), mimeType: f.type || (kind === "audio" ? "audio/webm" : "image/jpeg") });
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <div className="mx-auto w-full max-w-xl px-5 py-8">
        <div className="mb-5 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(229,9,20,0.08)] px-3 py-1 text-xs font-semibold text-[#E50914]">
            <Stethoscope className="size-3.5" /> Diagnostic
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#111827]">Que se passe-t-il avec ta voiture&nbsp;?</h1>
          <p className="mt-1 text-sm text-[#6B7280]">Sache ce qu'elle a — et le juste prix — avant d'aller au garage.</p>
        </div>

        {/* Vehicle */}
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

        {/* Mode tabs */}
        <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-[#ECEDEF] p-1 text-sm font-semibold">
          {([["symptom", "📝 Symptôme"], ["audio", "🎙️ Bruit"], ["photo", "💡 Voyant"]] as [Mode, string][]).map(([m, label]) => (
            <button key={m} onClick={() => { setMode(m); setResult(null); setError(null); }}
              className={"rounded-lg py-2 " + (mode === m ? "bg-white text-[#111827] shadow-sm" : "text-[#6B7280]")}>
              {label}
            </button>
          ))}
        </div>

        {/* Entry */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          {mode === "symptom" && (
            <div className="grid grid-cols-1 gap-2">
              {SYMPTOMS.map((s) => (
                <button key={s.code} disabled={loading} onClick={() => send({ mode: "symptom", symptomCode: s.code })}
                  className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-3 text-left text-sm hover:bg-secondary disabled:opacity-50">
                  <span className="text-xl">{s.emoji}</span>
                  <span className="font-medium text-[#111827]">{s.label.fr}</span>
                </button>
              ))}
            </div>
          )}

          {mode === "audio" && (
            <div className="space-y-2">
              <p className="text-sm text-[#6B7280]">Enregistre le bruit (démarrage / ralenti), ou importe un fichier.</p>
              <input ref={audioRef} type="file" accept="audio/*,video/*" hidden onChange={(e) => onFile(e, "audio")} />
              {recording ? (
                <button onClick={stopRec} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E50914] font-semibold text-white">
                  <Square className="size-5" /> Arrêter l'enregistrement
                </button>
              ) : (
                <button onClick={startRec} disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#111827] font-semibold text-white disabled:opacity-50">
                  <Mic className="size-5" /> Enregistrer le bruit
                </button>
              )}
              <button onClick={() => audioRef.current?.click()} className="w-full py-2 text-sm font-medium text-[#6B7280]">Importer un fichier audio</button>
            </div>
          )}

          {mode === "photo" && (
            <div className="space-y-2">
              <p className="text-sm text-[#6B7280]">Prends en photo le voyant au tableau de bord (ou la zone concernée).</p>
              <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e, "photo")} />
              <button onClick={() => photoRef.current?.click()} disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#111827] font-semibold text-white disabled:opacity-50">
                <Camera className="size-5" /> Prendre / importer une photo
              </button>
            </div>
          )}
        </div>

        {loading && (
          <div className="mt-5 flex items-center justify-center gap-2 text-[#6B7280]">
            <Loader2 className="size-5 animate-spin" /> Analyse en cours…
          </div>
        )}
        {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}

        {/* Result — Yuka style */}
        {result && (() => {
          const top = result.causes[0];
          const sc = top ? diagnosisScore(top.severity, top.urgency) : 70;
          const col = scoreColor(sc);
          const veh = [make, model, year].filter(Boolean).join(" ");
          return (
            <div className="mt-6 space-y-3">
              {/* Score gauge */}
              <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5">
                <ScoreGauge score={sc} label={col.label} sublabel={veh || undefined} />
              </div>

              {/* Causes */}
              {result.causes.map((c, i) => (
                <div key={i} className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_6px_20px_rgba(0,0,0,0.05)]">
                  <div className="flex items-center gap-3">
                    <span className="size-3 shrink-0 rounded-full" style={{ background: severityColor(c.severity) }} />
                    <div className="min-w-0 flex-1">
                      {i === 0 && <p className="text-[11px] font-bold uppercase tracking-wide text-[#8a909a]">Cause la plus probable</p>}
                      <h3 className="font-extrabold text-[#111827]">{c.label}</h3>
                    </div>
                    <span className="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: scoreColor(diagnosisScore(c.severity, c.urgency)).soft, color: severityColor(c.severity) }}>
                      {LIKELIHOOD[c.likelihood]}
                    </span>
                  </div>
                  <p className={"ml-6 mt-1 text-xs font-semibold " + (URGENCY[c.urgency]?.c ?? "")}>{URGENCY[c.urgency]?.t}</p>
                  <p className="ml-6 mt-1 text-sm text-[#6B7280]">{c.explanation}</p>
                  {c.estimate && (
                    <div className="ml-6 mt-3 flex items-center justify-between rounded-xl bg-[#F6F7F9] p-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8a909a]">Prix juste estimé</p>
                        <p className="text-xl font-extrabold text-[#111827]">{eur(c.estimate.total.low)} – {eur(c.estimate.total.high)}</p>
                        <p className="text-[11px] text-[#9AA3AF]">MO {c.estimate.labor.hours} h × {eur(c.estimate.labor.rate)}/h · ⚠️ vigilance &gt; {eur(c.estimate.overchargeThreshold)}</p>
                      </div>
                      <span className="text-2xl">🔧</span>
                    </div>
                  )}
                </div>
              ))}

              <button onClick={() => { setResult(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className="mx-auto mt-2 flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(18,161,80,.35)]"
                style={{ backgroundImage: "linear-gradient(90deg,#17c964,#12a150)" }}>
                ⟳ Diagnostiquer un autre problème
              </button>

              <p className="px-1 pt-1 text-center text-[11px] leading-relaxed text-[#9AA3AF]">{result.disclaimer}</p>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
