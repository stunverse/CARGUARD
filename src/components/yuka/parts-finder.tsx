"use client";

import { useEffect, useState } from "react";
import { Tag, ExternalLink } from "lucide-react";
import { retailersFor, type PartTerms, type LookupVehicle, type RetailerLink } from "@/lib/parts/retailers";

const TONE_DOT: Record<RetailerLink["tone"], string> = {
  amazon: "#ff9900",
  ebay: "#2d5bff",
  shop: "#17c964",
  oscaro: "#e2001a",
  auto: "#6b7280",
};

const eur = (n: number, locale: "en" | "fr") =>
  new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US", {
    style: "currency",
    currency: locale === "fr" ? "EUR" : "USD",
    maximumFractionDigits: 0,
  }).format(n);

/**
 * "Find the part cheaper" block. Renders localized retailer links (US for
 * English users, FR for French users) pre-filled with the vehicle + part,
 * with an online-savings framing. Drops into any result card.
 */
export function PartsFinder({
  terms,
  vehicle,
  part,
  localeOverride,
  className = "",
}: {
  terms: PartTerms;
  vehicle: LookupVehicle;
  part?: { aftermarket: [number, number]; oem: [number, number] } | null;
  localeOverride?: "en" | "fr";
  className?: string;
}) {
  // Detect user language on the client so English users get US retailers.
  const [locale, setLocale] = useState<"en" | "fr">(localeOverride ?? "en");
  useEffect(() => {
    if (localeOverride) return;
    const lang = (navigator.language || "en").toLowerCase();
    setLocale(lang.startsWith("fr") ? "fr" : "en");
  }, [localeOverride]);

  const links = retailersFor(locale, vehicle, terms);
  const afLow = part?.aftermarket?.[0];
  const oemHigh = part?.oem?.[1];
  const save = afLow != null && oemHigh != null ? Math.max(0, oemHigh - afLow) : 0;

  const t =
    locale === "fr"
      ? {
          title: "Trouver la pièce moins chère",
          from: (p: string) => `En ligne dès ${p}`,
          save: (p: string) => `jusqu'à ~${p} d'économie vs pièce d'origine au garage`,
          foot: "Liens vers les enseignes — vérifie la compatibilité avant d'acheter.",
        }
      : {
          title: "Find the part cheaper",
          from: (p: string) => `Online from ${p}`,
          save: (p: string) => `up to ~${p} saved vs a dealer OEM part`,
          foot: "Links to retailers — check fitment before buying.",
        };

  return (
    <div className={`rounded-2xl border border-[#edeff3] bg-white p-3.5 ${className}`}>
      <div className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-lg bg-[#eef1f5] text-[#475569]">
          <Tag className="size-4" />
        </span>
        <p className="text-sm font-extrabold text-[#111827]">{t.title}</p>
      </div>

      {afLow != null && (
        <p className="mt-2 inline-flex flex-wrap items-baseline gap-x-1.5 rounded-xl bg-[#eafaf1] px-3 py-1.5 text-xs font-bold text-[#0f7a3d]">
          {t.from(eur(afLow, locale))}
          {save > 0 && <span className="font-semibold text-[#2f8f57]">· {t.save(eur(save, locale))}</span>}
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        {links.map((r) => (
          <a
            key={r.key}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="flex items-center gap-2 rounded-xl border border-[#e6e9ef] bg-white px-3 py-2.5 text-sm font-bold text-[#111827] transition active:scale-[0.98] hover:border-[#d7dbe3] hover:bg-[#f8f9fb]"
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: TONE_DOT[r.tone] }} />
            <span className="min-w-0 flex-1 truncate">{r.name}</span>
            <ExternalLink className="size-3.5 shrink-0 text-[#9aa3af]" />
          </a>
        ))}
      </div>

      <p className="mt-2.5 px-0.5 text-[11px] leading-relaxed text-[#9aa3af]">{t.foot}</p>
    </div>
  );
}
