"use client";

import { useEffect, useRef, useState } from "react";
import { Stethoscope, Mic, Camera, Square, ReceiptText, Wrench } from "lucide-react";
import { SYMPTOMS } from "@/lib/diagnosis/symptoms";
import { REGION_LABEL, GARAGE_LABEL, type Region, type GarageType } from "@/lib/repair/constants";
import { DailyToolGate } from "@/components/daily-tool-gate";
import { ScoreGauge } from "@/components/yuka/score-gauge";
import { diagnosisScore, scoreColor, severityColor } from "@/lib/ui/score";
import { Screen, Hero, Sheet, Card, GradientButton, fieldClass } from "@/components/yuka/kit";
import { ResultSkeleton } from "@/components/yuka/motion";
import { haptic, hapticSuccess } from "@/lib/haptic";
import { extractAudioFeatures, type AudioFeatures } from "@/lib/audio/features";
import { SourceBadge, MeasuredFacts } from "@/components/yuka/explain";
import { ResultShareBar, type ShareReport } from "@/components/yuka/share-bar";
import { NextSteps } from "@/components/yuka/next-steps";
import { loadVehicle, saveVehicle } from "@/lib/vehicle-memory";
import { compressImage } from "@/lib/image-compress";
import { postJson } from "@/lib/net";
import { saveHistory } from "@/lib/history";
import { useI18n } from "@/components/i18n-provider";
import { VehicleIdentifier } from "@/components/yuka/vehicle-identifier";
import { PartsFinder } from "@/components/yuka/parts-finder";
import { termsForLabel } from "@/lib/parts/retailers";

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

type Lang = "en" | "fr";
const money = (n: number, locale: Lang) =>
  new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US", {
    style: "currency",
    currency: locale === "fr" ? "EUR" : "USD",
    maximumFractionDigits: 0,
  }).format(n);

const LIKELIHOOD: Record<Lang, Record<string, string>> = {
  fr: { high: "Très probable", medium: "Possible", low: "Moins probable" },
  en: { high: "Very likely", medium: "Possible", low: "Less likely" },
};
const URGENCY: Record<Lang, Record<string, { t: string; c: string }>> = {
  fr: {
    ok: { t: "🟢 Tu peux rouler prudemment", c: "text-risk-low" },
    soon: { t: "🟠 À faire rapidement", c: "text-amber-600" },
    stop: { t: "🔴 Arrête-toi, ne roule plus", c: "text-red-600" },
  },
  en: {
    ok: { t: "🟢 OK to drive with care", c: "text-risk-low" },
    soon: { t: "🟠 Fix soon", c: "text-amber-600" },
    stop: { t: "🔴 Stop driving now", c: "text-red-600" },
  },
};

function buildDiagnosisReport(res: Result, make: string, model: string, year: string, locale: Lang): ShareReport {
  const fr = locale === "fr";
  const veh = [make, model, year].filter(Boolean).join(" ");
  const top = res.causes[0];
  const urgPlain: Record<string, { label: string; tone: "good" | "warn" | "bad" }> = {
    ok: { label: fr ? "Tu peux rouler prudemment" : "OK to drive with care", tone: "good" },
    soon: { label: fr ? "À faire rapidement" : "Fix soon", tone: "warn" },
    stop: { label: fr ? "Arrête-toi, ne roule plus" : "Stop driving now", tone: "bad" },
  };
  return {
    title: `${fr ? "Diagnostic" : "Diagnosis"}${veh ? " — " + veh : ""}`,
    verdict: top ? urgPlain[top.urgency] : undefined,
    summary: res.summary,
    rows: top?.estimate
      ? [{ label: fr ? "Prix juste estimé" : "Fair price estimate", value: `${money(top.estimate.total.low, locale)} – ${money(top.estimate.total.high, locale)}` }]
      : [],
    bullets: [
      {
        heading: fr ? "Causes possibles" : "Possible causes",
        items: res.causes.map((c) => `${c.label} — ${LIKELIHOOD[locale][c.likelihood]}`),
      },
    ],
    disclaimer: res.disclaimer,
  };
}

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
  const { locale } = useI18n();
  const fr = locale === "fr";
  const [mode, setMode] = useState<Mode>("symptom");
  const [make, setMake] = useState("Renault");
  const [model, setModel] = useState("Clio");
  const [year, setYear] = useState("2016");
  const [region, setRegion] = useState<Region>("ville");
  const [garageType, setGarageType] = useState<GarageType>("independant");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [features, setFeatures] = useState<AudioFeatures | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const acRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Smoothly scroll the result into view as soon as it (or the skeleton) appears.
  useEffect(() => {
    if (loading || result) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading, result]);

  // Prefill with the last vehicle the user worked on (carries across tools).
  useEffect(() => {
    const v = loadVehicle();
    if (v.make) setMake(v.make);
    if (v.model) setModel(v.model);
    if (v.year) setYear(v.year);
  }, []);

  async function send(payload: Record<string, unknown>) {
    setLoading(true);
    setError(null);
    setResult(null);
    // Keep the acoustic measurements shown alongside an audio diagnosis.
    setFeatures((payload.audioFeatures as AudioFeatures | undefined) ?? null);
    saveVehicle({ make, model, year });
    try {
      const d = await postJson<{ result: Result }>(
        "/api/diagnose",
        { make, model, year: year || null, region, garageType, locale, ...payload },
        { fr },
      );
      setResult(d.result);
      hapticSuccess();
      // Persist to history (best-effort). mode maps directly to the stored kind.
      const kind = (payload.mode as "symptom" | "audio" | "photo" | undefined) ?? "symptom";
      void saveHistory(kind, buildDiagnosisReport(d.result, make, model, year, locale));
    } catch (e) {
      setError(e instanceof Error ? e.message : fr ? "Erreur." : "Error.");
    } finally {
      setLoading(false);
    }
  }

  function stopMeter() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    rafRef.current = null;
    timerRef.current = null;
    acRef.current?.close().catch(() => {});
    acRef.current = null;
    setLevel(0);
  }

  async function startRec() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      mr.onstop = async () => {
        stopMeter();
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const [base64, audioFeatures] = await Promise.all([
          blobToB64(blob),
          extractAudioFeatures(await blob.arrayBuffer()).catch(() => null),
        ]);
        send({ mode: "audio", base64, mimeType: "audio/webm", audioFeatures });
      };
      mediaRef.current = mr;
      mr.start();
      setRecording(true);
      haptic(12);

      // Live input meter + elapsed timer to guide the capture.
      try {
        type Ctor = new () => AudioContext;
        const AC: Ctor =
          window.AudioContext ?? (window as unknown as { webkitAudioContext: Ctor }).webkitAudioContext;
        const ac = new AC();
        acRef.current = ac;
        const srcNode = ac.createMediaStreamSource(stream);
        const an = ac.createAnalyser();
        an.fftSize = 512;
        srcNode.connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        const loop = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) {
            const x = (v - 128) / 128;
            sum += x * x;
          }
          setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 3));
          rafRef.current = requestAnimationFrame(loop);
        };
        loop();
      } catch {
        /* meter is best-effort */
      }
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } catch {
      setError(fr ? "Micro indisponible — importe un fichier audio." : "Microphone unavailable — upload an audio file instead.");
    }
  }
  function stopRec() {
    mediaRef.current?.stop();
    setRecording(false);
    haptic(12);
  }

  // Clean up the meter/timer if the user navigates away mid-recording.
  useEffect(() => () => stopMeter(), []);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>, kind: Mode) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (kind === "audio") {
      // Compute acoustic features to ground the diagnosis; audio is already small.
      const audioFeatures = await extractAudioFeatures(await f.arrayBuffer()).catch(() => null);
      send({ mode: kind, base64: await blobToB64(f), mimeType: f.type || "audio/webm", audioFeatures });
    } else {
      // Downscale the photo before upload (field-network resilience).
      const { base64, mimeType } = await compressImage(f);
      send({ mode: kind, base64, mimeType });
    }
  }

  return (
    <Screen>
      <Hero
        glow="#FF2A2A"
        badge={{ icon: Stethoscope, label: fr ? "Diagnostic" : "Diagnosis" }}
        title={fr ? <>Que se passe-t-il<br />avec ta voiture&nbsp;?</> : <>What&apos;s wrong<br />with your car?</>}
        subtitle={fr ? "Sache ce qu'elle a — et le juste prix — avant d'aller au garage." : "Know what it is — and the fair price — before you go to the garage."}
      />
      <Sheet>
        {/* Vehicle identification (VIN / plate) */}
        <VehicleIdentifier
          className="mb-3"
          onResolved={(v) => {
            if (v.make) setMake(v.make);
            if (v.model) setModel(v.model);
            if (v.year) setYear(String(v.year));
          }}
        />
        {/* Vehicle (manual / editable) */}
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

        {/* Mode tabs */}
        <div className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-[#e4e7ee] p-1 text-sm font-bold">
          {([["symptom", fr ? "📝 Symptôme" : "📝 Symptom"], ["audio", fr ? "🎙️ Bruit" : "🎙️ Noise"], ["photo", fr ? "💡 Voyant" : "💡 Warning light"]] as [Mode, string][]).map(([m, label]) => (
            <button key={m} onClick={() => { haptic(6); setMode(m); setResult(null); setError(null); }}
              className={"rounded-xl py-2.5 transition active:scale-95 " + (mode === m ? "bg-white text-[#111827] shadow-[0_4px_12px_rgba(17,24,39,0.1)]" : "text-[#6B7280]")}>
              {label}
            </button>
          ))}
        </div>

        {/* Entry */}
        <Card key={mode} className="cg-rise p-4">
          {mode === "symptom" && (
            <div className="grid grid-cols-1 gap-2.5">
              {SYMPTOMS.map((s) => (
                <button key={s.code} disabled={loading} onClick={() => { haptic(); send({ mode: "symptom", symptomCode: s.code }); }}
                  className="flex items-center gap-3 rounded-2xl border border-[#edeff3] bg-white p-3 text-left text-sm shadow-[0_2px_8px_rgba(17,24,39,0.04)] transition active:scale-[0.98] hover:border-[#dfe3ea] disabled:opacity-50">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f3f5f9] text-xl">{s.emoji}</span>
                  <span className="font-bold text-[#111827]">{s.label[locale]}</span>
                </button>
              ))}
            </div>
          )}

          {mode === "audio" && (
            <div className="space-y-2.5">
              <input ref={audioRef} type="file" accept="audio/*,video/*" hidden onChange={(e) => onFile(e, "audio")} />

              {!recording && !loading && (
                <div className="rounded-2xl border border-[#edeff3] bg-[#f8f9fb] p-3.5">
                  <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">{fr ? "Pour une analyse fiable" : "For a reliable read"}</p>
                  <ol className="space-y-1.5 text-sm text-[#374151]">
                    {(fr
                      ? ["Approche le micro du moteur (≈ 30 cm), à l'abri du vent.", "Démarre à froid, laisse tourner au ralenti ~5 s.", "Accélère franchement une fois, puis relâche.", "Vise 10-15 s au total."]
                      : ["Hold the mic near the engine (~1 ft), shielded from wind.", "Cold-start, let it idle ~5 s.", "Rev it firmly once, then release.", "Aim for 10-15 s total."]
                    ).map((s, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E50914]/10 text-[11px] font-extrabold text-[#E50914]">{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {recording && (() => {
                const phase = elapsed < 5 ? (fr ? "Ralenti — laisse tourner" : "Idle — let it run")
                  : elapsed < 10 ? (fr ? "Accélère franchement une fois" : "Rev it firmly once")
                  : (fr ? "Parfait — tu peux arrêter" : "Great — you can stop");
                const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
                return (
                  <div className="rounded-2xl border border-[#edeff3] bg-white p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-extrabold text-[#E50914]">
                        <span className="inline-block size-2.5 animate-pulse rounded-full bg-[#E50914]" />
                        {fr ? "Enregistrement" : "Recording"}
                      </span>
                      <span className="font-display text-sm font-bold tabular-nums text-[#111827]">{mmss}</span>
                    </div>
                    {/* live level meter */}
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#ECEDEF]">
                      <div className="h-full rounded-full transition-[width] duration-75"
                        style={{ width: `${Math.round(level * 100)}%`, backgroundImage: "linear-gradient(90deg,#2ee07f,#ffb454,#E50914)" }} />
                    </div>
                    <p className="mt-2 text-center text-sm font-semibold text-[#374151]">{phase}</p>
                    {level < 0.06 && <p className="mt-1 text-center text-xs text-amber-600">{fr ? "Son faible — rapproche le micro." : "Low signal — move the mic closer."}</p>}
                  </div>
                );
              })()}

              {recording ? (
                <GradientButton tone="red" onClick={stopRec}><Square className="size-5" /> {fr ? "Arrêter et analyser" : "Stop and analyze"}</GradientButton>
              ) : (
                <GradientButton tone="dark" onClick={startRec} disabled={loading}><Mic className="size-5" /> {fr ? "Enregistrer le bruit" : "Record the noise"}</GradientButton>
              )}
              <button onClick={() => audioRef.current?.click()} className="w-full py-2 text-sm font-semibold text-[#6B7280]">{fr ? "Importer un fichier audio" : "Upload an audio file"}</button>
            </div>
          )}

          {mode === "photo" && (
            <div className="space-y-2.5">
              <p className="text-sm text-[#6B7280]">{fr ? "Prends en photo le voyant au tableau de bord (ou la zone concernée)." : "Take a photo of the dashboard warning light (or the affected area)."}</p>
              <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e, "photo")} />
              <GradientButton tone="dark" onClick={() => photoRef.current?.click()} disabled={loading}>
                <Camera className="size-5" /> {fr ? "Prendre / importer une photo" : "Take / upload a photo"}
              </GradientButton>
            </div>
          )}
        </Card>

        <div ref={resultRef} className="scroll-mt-4">
        {loading && (
          <div className="mt-6 cg-fade">
            <p className="mb-3 flex items-center justify-center gap-2 text-sm font-semibold text-[#6B7280]">
              <span className="inline-block size-2 animate-ping rounded-full bg-[#E50914]" /> {fr ? "Analyse en cours…" : "Analyzing…"}
            </p>
            <ResultSkeleton rows={2} />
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
              {/* Score gauge — dark glow card */}
              <div
                className="cg-rise relative overflow-hidden rounded-[26px] p-5 text-center"
                style={{ backgroundImage: `radial-gradient(120% 90% at 50% 0%, ${col.main}3a 0%, ${col.main}00 60%), linear-gradient(165deg,#1d2440,#0e1322)` }}
              >
                {veh && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#aab2c7]">{veh}</p>}
                <div className="flex justify-center">
                  <ScoreGauge score={sc} label={col.label} />
                </div>
              </div>

              {/* Why this result — source + objective measurements */}
              <div className="cg-rise flex flex-wrap items-center gap-2" style={{ animationDelay: "40ms" }}>
                <SourceBadge kind="diagnosis" value={result.source} locale={locale} />
              </div>
              {result.summary && (
                <p className="cg-rise px-1 text-sm leading-relaxed text-[#374151]" style={{ animationDelay: "50ms" }}>
                  {result.summary}
                </p>
              )}
              {features && result.source === "ai" && (
                <div className="cg-rise" style={{ animationDelay: "60ms" }}>
                  <MeasuredFacts features={features} locale={locale} />
                </div>
              )}

              {/* Causes */}
              {result.causes.map((c, i) => {
                const sev = severityColor(c.severity);
                return (
                  <Card key={i} className="cg-rise p-4" style={{ animationDelay: `${(i + 1) * 70}ms` }}>
                    <div className="flex items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] text-white" style={{ backgroundImage: `linear-gradient(135deg,${sev}, ${sev}cc)`, boxShadow: `0 8px 20px ${sev}55` }}>
                        <Stethoscope className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        {i === 0 && <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">{fr ? "Cause la plus probable" : "Most likely cause"}</p>}
                        <h3 className="font-extrabold text-[#111827]">{c.label}</h3>
                      </div>
                      <span className="shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold" style={{ background: scoreColor(diagnosisScore(c.severity, c.urgency)).soft, color: sev }}>
                        {LIKELIHOOD[locale][c.likelihood]}
                      </span>
                    </div>
                    <p className={"mt-2.5 text-xs font-bold " + (URGENCY[locale][c.urgency]?.c ?? "")}>{URGENCY[locale][c.urgency]?.t}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">{c.explanation}</p>
                    {c.estimate && (
                      <div className="mt-3 flex items-center justify-between rounded-2xl border border-[#edeff3] bg-gradient-to-b from-[#f8f9fb] to-[#f1f3f7] p-3.5">
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">{fr ? "Prix juste estimé" : "Fair price estimate"}</p>
                          <p className="text-xl font-extrabold text-[#111827]">{money(c.estimate.total.low, locale)} – {money(c.estimate.total.high, locale)}</p>
                          <p className="text-[11px] text-[#9AA3AF]">{fr ? "MO" : "Labor"} {c.estimate.labor.hours} h × {money(c.estimate.labor.rate, locale)}/h · ⚠️ {fr ? "vigilance" : "watch"} &gt; {money(c.estimate.overchargeThreshold, locale)}</p>
                        </div>
                        <span className="text-2xl">🔧</span>
                      </div>
                    )}
                    {c.estimate && (
                      <PartsFinder
                        className="mt-3"
                        vehicle={{ make, model, year }}
                        part={c.estimate.part}
                        terms={termsForLabel(c.label)}
                      />
                    )}
                  </Card>
                );
              })}

              <div className="cg-rise pt-1">
                <ResultShareBar report={buildDiagnosisReport(result, make, model, year, locale)} locale={locale} />
              </div>

              <div className="cg-rise">
                <NextSteps
                  locale={locale}
                  items={[
                    { href: "/repair-estimate", icon: Wrench, title: fr ? "Estimer le prix de la réparation" : "Estimate the repair price", desc: fr ? "Connais le juste prix avant le garage." : "Know the fair price before the garage." },
                    { href: "/devis", icon: ReceiptText, title: fr ? "Vérifier un devis du garage" : "Check a garage quote", desc: fr ? "Photo du devis → analyse anti-arnaque." : "Snap the quote → anti-scam check." },
                  ]}
                />
              </div>

              <GradientButton tone="dark" className="mt-2" style={{ backgroundImage: "linear-gradient(135deg,#2ee07f,#12a150)", boxShadow: "0 16px 34px rgba(18,161,80,.38)" }}
                onClick={() => { setResult(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                ⟳ {fr ? "Diagnostiquer un autre problème" : "Diagnose another problem"}
              </GradientButton>

              <p className="px-1 pt-1 text-center text-[11px] leading-relaxed text-[#9AA3AF]">{result.disclaimer}</p>
            </div>
          );
        })()}
        </div>
      </Sheet>
    </Screen>
  );
}
