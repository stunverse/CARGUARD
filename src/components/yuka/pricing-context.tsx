"use client";

import { REGION_LABEL, GARAGE_LABEL, type Region, type GarageType } from "@/lib/repair/constants";
import { fieldClass } from "@/components/yuka/kit";
import type { Locale } from "@/lib/i18n";

/**
 * Price-calibration block shared by the daily tools and the garage form.
 * Two optional selectors (area tier + garage type) that localise the "fair
 * price" maths. Plain-language labels + a helper so a new user understands
 * what they're for — and can safely ignore them (sensible defaults).
 */
export function PricingContext({
  region,
  garageType,
  onRegion,
  onGarage,
  locale,
  className = "",
}: {
  region: Region;
  garageType: GarageType;
  onRegion: (r: Region) => void;
  onGarage: (g: GarageType) => void;
  locale: Locale;
  className?: string;
}) {
  const fr = locale === "fr";
  return (
    <div className={className}>
      <p className="text-xs font-extrabold text-[#111827]">
        {fr ? "Affiner le prix" : "Fine-tune the price"}{" "}
        <span className="font-semibold text-[#9aa3af]">{fr ? "(optionnel)" : "(optional)"}</span>
      </p>
      <p className="mb-2 mt-0.5 text-[11px] leading-snug text-[#9aa3af]">
        {fr
          ? "Pour estimer un prix juste près de chez toi. Les valeurs par défaut conviennent si tu ne sais pas."
          : "So we can estimate a fair price near you. The defaults are fine if you're unsure."}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block px-1 text-[11px] font-semibold text-[#6B7280]">{fr ? "Ta zone" : "Your area"}</span>
          <select className={fieldClass} value={region} onChange={(e) => onRegion(e.target.value as Region)}>
            {(Object.keys(REGION_LABEL) as Region[]).map((k) => (
              <option key={k} value={k}>{REGION_LABEL[k][locale]}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block px-1 text-[11px] font-semibold text-[#6B7280]">{fr ? "Ton garage" : "Your garage"}</span>
          <select className={fieldClass} value={garageType} onChange={(e) => onGarage(e.target.value as GarageType)}>
            {(Object.keys(GARAGE_LABEL) as GarageType[]).map((k) => (
              <option key={k} value={k}>{GARAGE_LABEL[k][locale]}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
