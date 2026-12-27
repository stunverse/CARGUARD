"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Routes whose TOP area is dark (hero / brand gradient) -> the status bar
// should use light icons. Everything else is a light screen -> dark icons.
const DARK_TOP_PREFIXES = [
  "/dashboard",
  "/login",
  "/signup",
  "/diagnostic",
  "/devis",
  "/repair-estimate",
  "/app",
  "/inspections/new",
];

function isDarkTop(path: string): boolean {
  if (path === "/") return true;
  // Localized marketing landing (/en, /fr, ...) is a dark hero.
  if (/^\/[a-z]{2}(\/|$)/.test(path) && !path.startsWith("/api")) {
    // only the 2-letter locale roots, not e.g. /ab/itrary deep light pages
    const seg = path.split("/")[1];
    if (["en", "fr"].includes(seg)) return true;
  }
  return DARK_TOP_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));
}

/**
 * Native (Capacitor) status-bar wiring. No-op on the web / PWA build.
 *  - Draws the web view edge-to-edge under the status bar (overlay), matching
 *    the CSS safe-area handling, so the native app is full-bleed.
 *  - Switches the status-bar icon style per route so the clock/battery stay
 *    legible on both dark heroes and light screens.
 */
export function StatusBarManager() {
  const pathname = usePathname();

  // One-time: go edge-to-edge and reveal the app once it's ready.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor?.isNativePlatform?.()) return;
        const { StatusBar } = await import("@capacitor/status-bar");
        if (cancelled) return;
        await StatusBar.setOverlaysWebView({ overlay: true });
      } catch {
        /* plugin not available (web build, or native projects not synced) */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Per-route: adapt the icon style to the top of the current screen.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor?.isNativePlatform?.()) return;
        const { StatusBar, Style } = await import("@capacitor/status-bar");
        if (cancelled) return;
        // Style.Dark = light icons (for dark backgrounds); Style.Light = dark icons.
        await StatusBar.setStyle({ style: isDarkTop(pathname) ? Style.Dark : Style.Light });
      } catch {
        /* no-op off native */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
