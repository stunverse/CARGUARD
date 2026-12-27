// Lightweight tactile feedback with no native dependency. Uses the Web
// Vibration API, which works inside the Capacitor Android WebView and on
// Android/PWA browsers; it's a silent no-op where unsupported (iOS Safari).
// For richer iOS haptics, swap in @capacitor/haptics later behind this helper.
export function haptic(ms = 8): void {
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
