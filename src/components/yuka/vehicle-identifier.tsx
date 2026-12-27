"use client";

import { useState } from "react";
import { Search, Loader2, Check, ScanLine, CreditCard } from "lucide-react";
import { Card, fieldClass } from "@/components/yuka/kit";
import { useI18n } from "@/components/i18n-provider";

export interface ResolvedVehicle {
  make: string | null;
  model: string | null;
  year: number | null;
  fuelType: string | null;
  trim: string | null;
  vin: string | null;
  plate: string | null;
}

type Mode = "vin" | "plate";

/**
 * VIN / license-plate vehicle identifier. Looks the vehicle up server-side and
 * calls onResolved so the parent can pre-fill make/model/year. Manual fields
 * stay available in the parent as a fallback.
 */
export function VehicleIdentifier({
  onResolved,
  country = "US",
  className = "",
}: {
  onResolved: (v: ResolvedVehicle) => void;
  country?: string;
  className?: string;
}) {
  const { locale } = useI18n();
  const fr = locale === "fr";
  const [mode, setMode] = useState<Mode>("vin");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolved, setResolved] = useState<ResolvedVehicle | null>(null);

  async function run() {
    const v = value.trim();
    if (!v) return;
    setLoading(true);
    setError(null);
    setResolved(null);
    try {
      const res = await fetch("/api/vehicle/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "vin" ? { vin: v, locale } : { plate: v, country, locale }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? (fr ? "Recherche impossible." : "Lookup failed."));
      const vehicle = d.vehicle as ResolvedVehicle;
      setResolved(vehicle);
      onResolved(vehicle);
    } catch (e) {
      setError(e instanceof Error ? e.message : fr ? "Recherche impossible." : "Lookup failed.");
    } finally {
      setLoading(false);
    }
  }

  const label = resolved
    ? [resolved.make, resolved.model, resolved.year].filter(Boolean).join(" ")
    : "";

  return (
    <Card className={`p-4 ${className}`}>
      {/* Mode toggle */}
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-[#e4e7ee] p-1 text-sm font-bold">
        {([["vin", "VIN", ScanLine], ["plate", fr ? "Plaque" : "Plate", CreditCard]] as [Mode, string, typeof ScanLine][]).map(([m, t, Icon]) => (
          <button
            key={m}
            type="button"
            onClick={() => { setMode(m); setError(null); }}
            className={"flex items-center justify-center gap-1.5 rounded-xl py-2.5 transition " + (mode === m ? "bg-white text-[#111827] shadow-[0_4px_12px_rgba(17,24,39,0.1)]" : "text-[#6B7280]")}
          >
            <Icon className="size-4" /> {t}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          className={fieldClass + " flex-1 uppercase placeholder:normal-case"}
          placeholder={mode === "vin" ? (fr ? "N° de châssis (VIN) — 17 car." : "VIN — 17 characters") : (fr ? "Plaque d'immatriculation" : "License plate")}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
        />
        <button
          type="button"
          onClick={run}
          disabled={loading || !value.trim()}
          aria-label={fr ? "Rechercher le véhicule" : "Look up vehicle"}
          className="flex size-12 shrink-0 items-center justify-center rounded-xl text-white transition active:translate-y-px disabled:opacity-50"
          style={{ backgroundImage: "linear-gradient(135deg,#2b3450,#111827)", boxShadow: "0 8px 20px rgba(17,24,39,.3)" }}
        >
          {loading ? <Loader2 className="size-5 animate-spin" /> : <Search className="size-5" />}
        </button>
      </div>

      {resolved ? (
        <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-[#17c964]/30 bg-gradient-to-br from-[#eafaf1] to-[#f1fbf5] p-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2ee07f] to-[#12a150] text-white shadow-[0_6px_14px_rgba(18,161,80,.35)]">
            <Check className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#0f7a3d]">{label || (fr ? "Véhicule trouvé" : "Vehicle found")}</p>
            {(resolved.trim || resolved.fuelType) && (
              <p className="truncate text-xs text-[#2f8f57]">{[resolved.trim, resolved.fuelType].filter(Boolean).join(" · ")}</p>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-2 px-1 text-xs text-[#9aa3af]">
          {mode === "vin"
            ? (fr ? "On pré-remplit marque, modèle et année automatiquement." : "We auto-fill make, model and year for you.")
            : (fr ? "Recherche par plaque (données officielles) — complète manuellement si indisponible." : "Plate lookup (official data) — fill in manually if unavailable.")}
        </p>
      )}

      {error && <p className="mt-2 px-1 text-xs font-semibold text-red-600">{error}</p>}
    </Card>
  );
}
