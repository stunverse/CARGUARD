"use client";

// Explainability primitives — surface *why* a result says what it says, so an
// anti-scam tool is itself transparent. Used across the daily tools.

import type { AudioFeatures } from "@/lib/audio/features";

type Lang = "en" | "fr";

// A small chip stating where a result comes from. "Verified" sources (our
// catalog / symptom knowledge base) read green; AI estimates read neutral so
// the user knows to treat them as indicative.
export function SourceBadge({
  kind,
  value,
  locale,
}: {
  kind: "diagnosis" | "estimate";
  value: string;
  locale: Lang;
}) {
  const fr = locale === "fr";
  const map: Record<string, Record<string, { label: string; verified: boolean }>> = {
    diagnosis: {
      ai: { label: fr ? "Analyse IA du média" : "AI media analysis", verified: false },
      symptom: { label: fr ? "Base de symptômes" : "Symptom knowledge base", verified: true },
    },
    estimate: {
      catalog: { label: fr ? "Catalogue vérifié" : "Verified catalog", verified: true },
      ai: { label: fr ? "Estimation IA" : "AI estimate", verified: false },
    },
  };
  const m = map[kind]?.[value] ?? { label: value, verified: false };
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold"
      style={
        m.verified
          ? { borderColor: "#bfe8cf", background: "#eafaf0", color: "#12a150" }
          : { borderColor: "#dfe3ec", background: "#f4f6fa", color: "#4b5563" }
      }
    >
      {m.verified ? "✓" : "✦"} {m.label}
    </span>
  );
}

// Objective acoustic measurements behind an audio diagnosis — turns "the AI
// thinks X" into "here is what the sound actually measured".
export function MeasuredFacts({ features, locale }: { features: AudioFeatures; locale: Lang }) {
  const fr = locale === "fr";
  const b = features.bandEnergyPct;
  const chips = [
    { k: fr ? "Fréquence dominante" : "Dominant frequency", v: `${features.dominantFreqHz} Hz` },
    { k: fr ? "Énergie grave/médium/aigu" : "Energy low/mid/high", v: `${b.low}/${b.mid}/${b.high}%` },
    { k: fr ? "Dynamique" : "Dynamics", v: `${features.loudness.dynamicRangeDb} dB` },
    {
      k: fr ? "Montée en régime" : "Rev",
      v: features.loudness.revDetected ? (fr ? "détectée" : "detected") : (fr ? "non" : "no"),
    },
    { k: fr ? "Rugosité (cliquetis)" : "Roughness (rattle)", v: `${features.roughness}/100` },
  ];
  return (
    <div className="rounded-[18px] border border-[#e7ebf2] bg-white p-4">
      <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">
        {fr ? "Ce qu'on a mesuré" : "What we measured"}
      </p>
      <p className="mt-0.5 text-[11px] leading-relaxed text-[#9AA3AF]">
        {fr
          ? "Mesures acoustiques objectives du son — l'analyse s'appuie dessus, pas sur une impression."
          : "Objective acoustic measurements — the analysis is grounded in these, not a guess."}
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        {chips.map((c) => (
          <div key={c.k} className="rounded-xl bg-[#f6f8fb] px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9aa3af]">{c.k}</p>
            <p className="text-sm font-extrabold text-[#111827]">{c.v}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
