"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck, Stethoscope, ReceiptText, Wrench, Bell, Sparkles } from "lucide-react";
import { getOffers, initRevenueCat, isNative, purchase, restore, type PlanOffer } from "@/lib/billing/revenuecat";
import { Card, IconChip, GradientButton } from "@/components/yuka/kit";

const PERKS: { icon: React.ComponentType<{ className?: string }>; text: string; tone: "red" | "orange" | "blue" | "green" }[] = [
  { icon: Stethoscope, text: "Diagnostic illimité (bruit, voyant, symptôme)", tone: "red" },
  { icon: ReceiptText, text: "Vérification de devis illimitée", tone: "orange" },
  { icon: Wrench, text: "Prix pièce + main-d'œuvre pour ton modèle", tone: "blue" },
  { icon: Bell, text: "Rappels d'entretien pour tous tes véhicules", tone: "green" },
];

export function SubscribeClient({
  userId, entitled, plan, trialEndsAt,
}: {
  userId: string; entitled: boolean; plan: string; trialEndsAt: string | null;
}) {
  const router = useRouter();
  const [native, setNative] = useState(false);
  const [offers, setOffers] = useState<PlanOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const isNat = await isNative();
      if (!alive) return;
      setNative(isNat);
      if (isNat) {
        try {
          await initRevenueCat(userId);
          const o = await getOffers();
          if (alive) setOffers(o);
        } catch { /* offers unavailable */ }
      }
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
  }, [userId]);

  async function buy(id: string) {
    setBusy(true); setMsg(null);
    try {
      const ok = await purchase(id);
      if (ok) { setMsg("Abonnement activé 🎉"); setTimeout(() => router.push("/garage"), 800); }
      else setMsg("Achat non confirmé. Réessaie.");
    } catch { setMsg("Achat annulé ou échoué."); }
    finally { setBusy(false); }
  }
  async function doRestore() {
    setBusy(true); setMsg(null);
    try {
      const ok = await restore();
      setMsg(ok ? "Achats restaurés ✅" : "Aucun abonnement trouvé.");
      if (ok) setTimeout(() => router.refresh(), 600);
    } catch { setMsg("Restauration impossible."); }
    finally { setBusy(false); }
  }

  if (entitled) {
    return (
      <div className="px-5 py-10 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-risk-low/10 text-risk-low"><ShieldCheck className="size-8" /></span>
        <h1 className="mt-4 text-2xl font-extrabold text-[#111827]">Abonnement actif</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Plan {plan}. Toutes les fonctionnalités sont débloquées.</p>
        {trialEndsAt && <p className="mt-1 text-xs text-[#9AA3AF]">Essai jusqu'au {new Date(trialEndsAt).toLocaleDateString("fr-FR")}</p>}
        <div className="mx-auto mt-6 max-w-xs">
          <GradientButton tone="red" onClick={() => router.push("/garage")}>Aller à mon véhicule</GradientButton>
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 py-6">
      {/* Hero */}
      <div
        className="relative mb-5 overflow-hidden rounded-[26px] p-6 text-center text-white"
        style={{ backgroundImage: "radial-gradient(130% 90% at 50% 0%, rgba(255,42,42,0.4) 0%, rgba(255,42,42,0) 58%), linear-gradient(165deg,#1d2440,#0e1322)" }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "20px 20px" }} />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white" style={{ background: "rgba(255,42,42,0.2)", border: "1px solid rgba(255,42,42,0.4)" }}>
            <Sparkles className="size-3.5" /> Premium
          </span>
          <h1 className="mt-3 text-[26px] font-extrabold leading-tight text-white">CarGuard Premium</h1>
          <p className="mx-auto mt-2 max-w-xs text-sm text-[#aab2c7]">Ne te fais plus jamais arnaquer par un garagiste.</p>
        </div>
      </div>

      <Card className="p-5">
        <ul className="space-y-3.5">
          {PERKS.map((p, i) => (
            <li key={i} className="flex items-center gap-3 text-sm font-semibold text-[#374151]">
              <IconChip icon={p.icon} tone={p.tone} size={38} />
              {p.text}
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-5">
        {loading ? (
          <div className="flex justify-center py-6"><Loader2 className="size-6 animate-spin text-[#9AA3AF]" /></div>
        ) : native && offers.length > 0 ? (
          <div className="space-y-2.5">
            {offers.map((o) => (
              <GradientButton key={o.identifier} tone="red" disabled={busy} onClick={() => buy(o.identifier)} className="justify-between px-5">
                <span>{o.title}</span>
                <span>{o.priceString}{o.period ? ` / ${o.period}` : ""}</span>
              </GradientButton>
            ))}
            <button onClick={doRestore} disabled={busy} className="w-full py-2 text-sm font-semibold text-[#6B7280]">Restaurer mes achats</button>
          </div>
        ) : native ? (
          <p className="rounded-2xl bg-amber-50 p-4 text-center text-sm text-amber-800">
            Offres d'abonnement indisponibles pour le moment. Réessaie plus tard.
          </p>
        ) : (
          <div className="space-y-2.5">
            <p className="rounded-2xl border border-[#edeff3] bg-white p-4 text-center text-sm text-[#6B7280] shadow-[0_6px_18px_rgba(17,24,39,0.05)]">
              L'abonnement s'achète dans l'application mobile CarGuard (iOS / Android).
            </p>
            <Link href="/billing" className="flex h-12 w-full items-center justify-center rounded-2xl border border-[#E5E7EB] bg-white font-bold text-[#111827]">
              Gérer la facturation (web)
            </Link>
          </div>
        )}
        {msg && <p className="mt-3 text-center text-sm text-[#374151]">{msg}</p>}
      </div>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-[#9AA3AF]">
        Abonnement reconductible, résiliable à tout moment depuis les réglages de ton store.
        En continuant tu acceptes nos <Link href="/terms" className="underline">conditions</Link> et notre <Link href="/privacy" className="underline">confidentialité</Link>.
      </p>
    </div>
  );
}
