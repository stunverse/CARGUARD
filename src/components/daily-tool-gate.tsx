"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";

// Wraps a daily tool. When subscription enforcement is OFF (default today),
// the entitlement API reports entitled:true and children render unchanged.
// When ON, non-subscribers see a paywall CTA instead.
export function DailyToolGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "ok" | "paywall" | "login">("loading");

  useEffect(() => {
    let alive = true;
    fetch("/api/billing/entitlement")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (!d.enforced || d.entitled) setState("ok");
        else if (!d.authenticated) setState("login");
        else setState("paywall");
      })
      .catch(() => alive && setState("ok"));
    return () => { alive = false; };
  }, []);

  if (state === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-[#9AA3AF]" />
      </div>
    );
  }
  if (state === "ok") return <>{children}</>;

  const login = state === "login";
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-center justify-center px-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-[rgba(229,9,20,0.08)] text-[#E50914]">
        <Lock className="size-7" />
      </span>
      <h2 className="mt-4 text-xl font-extrabold text-[#111827]">
        {login ? "Connecte-toi pour continuer" : "Abonnement requis"}
      </h2>
      <p className="mt-1 text-sm text-[#6B7280]">
        {login
          ? "Cette fonctionnalité nécessite un compte CarGuard."
          : "Débloque le diagnostic, la vérification de devis et les prix réparation en illimité."}
      </p>
      <Link
        href={login ? "/login" : "/subscribe"}
        className="mt-5 flex h-12 w-full items-center justify-center rounded-xl font-semibold text-white"
        style={{ backgroundImage: "linear-gradient(90deg,#FF2A2A,#E50914)" }}
      >
        {login ? "Se connecter" : "Voir l'abonnement"}
      </Link>
    </div>
  );
}
