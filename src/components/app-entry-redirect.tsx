"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// When the marketing landing is opened inside the INSTALLED app (PWA standalone
// or the Capacitor native shell), skip the website-style page and go straight
// into the app. In a normal browser tab the landing still shows (web/SEO).
export function AppEntryRedirect({ to = "/dashboard" }: { to?: string }) {
  const router = useRouter();
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      window.matchMedia?.("(display-mode: fullscreen)").matches ||
      window.matchMedia?.("(display-mode: minimal-ui)").matches ||
      nav.standalone === true;
    let native = false;
    try {
      native = Boolean(
        (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.(),
      );
    } catch {
      /* not in a Capacitor shell */
    }
    if (standalone || native) {
      setRedirecting(true);
      router.replace(to);
    }
  }, [router, to]);

  if (!redirecting) return null;
  // Brief splash while routing into the app (covers the marketing flash).
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0e1322]">
      <div className="size-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
    </div>
  );
}
