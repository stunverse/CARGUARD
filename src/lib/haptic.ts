import { Capacitor } from "@capacitor/core";

// Tactile feedback.
//  • On a native build (iOS / Android via Capacitor) it fires the real system
//    haptic engine — crisp Taptic Engine feedback on iPhone.
//  • On the web / PWA it falls back to the Web Vibration API (works in the
//    Android WebView and Android browsers; a silent no-op on iOS Safari).
//
// `ms` keeps the call sites simple: a small value (≤8) maps to a Light impact,
// anything larger to a Medium impact on native.
export function haptic(ms = 8): void {
  // Native: use the Capacitor Haptics plugin (lazy import so web bundles don't
  // eagerly pull it in).
  if (Capacitor?.isNativePlatform?.()) {
    import("@capacitor/haptics")
      .then(({ Haptics, ImpactStyle }) => {
        Haptics.impact({ style: ms > 8 ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
      })
      .catch(() => {});
    return;
  }

  // Web fallback.
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & { vibrate?: (p: number | number[]) => boolean };
  if (typeof nav.vibrate === "function") {
    try {
      nav.vibrate(ms);
    } catch {
      /* ignore — feedback is best-effort */
    }
  }
}

// Stronger confirmation buzz for success states (e.g. a completed analysis).
export function hapticSuccess(): void {
  if (Capacitor?.isNativePlatform?.()) {
    import("@capacitor/haptics")
      .then(({ Haptics, NotificationType }) => {
        Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      })
      .catch(() => {});
    return;
  }
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & { vibrate?: (p: number | number[]) => boolean };
  nav.vibrate?.([10, 40, 10]);
}
