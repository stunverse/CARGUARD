"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Loader2, ShieldCheck, Stethoscope, ReceiptText, Wrench, Bell } from "lucide-react";
import { getOffers, initRevenueCat, isNative, purchase, restore, type PlanOffer } from "@/lib/billing/revenuecat";

const PERKS = [
  { icon: Stethoscope, text: "Diagnostic illimité (bruit, voyant, symptôme)" },
  { icon: ReceiptText, text: "Vérification de devis illimitée" },
  { icon: Wrench, text: "Prix pièce + main-d'œuvre pour ton modèle" },
  { icon: Bell, text: "Rappels d'entretien pour tous tes véhicules" },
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
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-risk-low/10 text-risk-low"><ShieldCheck className="size-7" /></span>
        <h1 className="mt-4 text-2xl font-extrabold text-[#111827]">Abonnement actif</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Plan {plan}. Toutes les fonctionnalités sont débloquées.</p>
        {trialEndsAt && <p className="mt-1 text-xs text-[#9AA3AF]">Essai jusqu'au {new Date(trialEndsAt).toLocaleDateString("fr-FR")}</p>}
        <Link href="/garage" className="mt-6 inline-flex h-12 items-center justify-center rounded-xl px-6 font-semibold text-white" style={{ backgroundImage: "linear-gradient(90deg,#FF2A2A,#E50914)" }}>Aller à mon véhicule</Link>
      </div>
    );
  }

  return (
    <div className="px-5 py-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-extrabold text-[#111827]">CarGuard Premium</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Ne te fais plus jamais arnaquer par un garagiste.</p>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <ul className="space-y-3">
          {PERKS.map((p, i) => (
            <li key={i} className="flex items-center gap-3 text-sm text-[#374151]">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[rgba(229,9,20,0.08)] text-[#E50914]"><p.icon className="size-4" /></span>
              {p.text}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="flex justify-center py-6"><Loader2 className="size-6 animate-spin text-[#9AA3AF]" /></div>
        ) : native && offers.length > 0 ? (
          <div className="space-y-2">
            {offers.map((o) => (
              <button key={o.identifier} disabled={busy} onClick={() => buy(o.identifier)}
                className="flex h-14 w-full items-center justify-between rounded-xl px-5 font-semibold text-white disabled:opacity-60"
                style={{ backgroundImage: "linear-gradient(90deg,#FF2A2A,#E50914)" }}>
                <span>{o.title}</span>
                <span>{o.priceString}{o.period ? ` / ${o.period}` : ""}</span>
              </button>
            ))}
            <button onClick={doRestore} disabled={busy} className="w-full py-2 text-sm font-medium text-[#6B7280]">Restaurer mes achats</button>
          </div>
        ) : native ? (
          <p className="rounded-xl bg-amber-50 p-4 text-center text-sm text-amber-800">
            Offres d'abonnement indisponibles pour le moment. Réessaie plus tard.
          </p>
        ) : (
          <div className="space-y-2">
            <p className="rounded-xl bg-[#F7F8FA] p-4 text-center text-sm text-[#6B7280]">
              L'abonnement s'achète dans l'application mobile CarGuard (iOS / Android).
            </p>
            <Link href="/billing" className="flex h-12 w-full items-center justify-center rounded-xl border border-[#E5E7EB] font-semibold text-[#111827]">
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
