"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { haptic } from "@/lib/haptic";

const THRESHOLD = 72; // px pulled before a release triggers a refresh
const MAX_PULL = 110; // visual clamp
const RESIST = 0.5; // drag resistance (feels elastic)

// Native-feeling pull-to-refresh for the mobile app column. Engages only when
// the page is scrolled to the very top and the user drags down with one finger.
// On release past the threshold it refreshes server data (router.refresh) and
// shows a spinner. No-op with a mouse / on desktop. Respects the running state
// so a second pull can't stack refreshes.
export function PullToRefresh({
  children,
  disabled = false,
}: {
  children: React.ReactNode;
  disabled?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // Never engage over the full-screen inspection wizard (own gestures).
  const off = disabled || pathname === "/inspections/new";
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const armed = useRef(false);
  const passedThreshold = useRef(false);
  const pullRef = useRef(0);
  pullRef.current = pull;

  useEffect(() => {
    if (off) return;

    function onStart(e: TouchEvent) {
      if (refreshing || e.touches.length !== 1) return;
      // Only arm the gesture when we're at the top of the page.
      if (window.scrollY > 0) return;
      startY.current = e.touches[0].clientY;
      armed.current = true;
      passedThreshold.current = false;
    }

    function onMove(e: TouchEvent) {
      if (!armed.current || startY.current === null || refreshing) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0 || window.scrollY > 0) {
        // Scrolling up or not at top anymore — cancel.
        armed.current = false;
        setPull(0);
        return;
      }
      // Pulling down at the top: take over the gesture.
      e.preventDefault();
      const dist = Math.min(dy * RESIST, MAX_PULL);
      setPull(dist);
      if (!passedThreshold.current && dist >= THRESHOLD) {
        passedThreshold.current = true;
        haptic(10); // tactile "you can let go now"
      } else if (passedThreshold.current && dist < THRESHOLD) {
        passedThreshold.current = false;
      }
    }

    async function onEnd() {
      if (!armed.current) return;
      armed.current = false;
      const shouldRefresh = pullRef.current >= THRESHOLD;
      if (shouldRefresh) {
        setRefreshing(true);
        setPull(THRESHOLD);
        router.refresh();
        // Keep the spinner up briefly so the refresh reads as deliberate.
        window.setTimeout(() => {
          setRefreshing(false);
          setPull(0);
        }, 650);
      } else {
        setPull(0);
      }
    }

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [off, refreshing, router]);

  const active = pull > 0 || refreshing;

  if (off) return <>{children}</>;

  return (
    <div className="relative">
      {/* Pull indicator — phone column only */}
      <div
        aria-hidden={!active}
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center lg:hidden"
        style={{
          transform: `translateY(${Math.max(pull - 36, 0)}px)`,
          opacity: active ? 1 : 0,
          transition: refreshing || pull === 0 ? "transform 0.25s ease, opacity 0.2s ease" : "none",
        }}
      >
        <span
          className="mt-2 flex size-9 items-center justify-center rounded-full bg-white text-[#E50914] shadow-[0_6px_18px_rgba(0,0,0,0.12)]"
          style={{ transform: `rotate(${pull * 2.2}deg)` }}
        >
          <Loader2 className={"size-5 " + (refreshing ? "animate-spin" : "")} />
        </span>
      </div>

      {/* Content follows the finger slightly */}
      <div
        style={{
          transform: pull > 0 ? `translateY(${pull * 0.5}px)` : undefined,
          transition: armed.current ? "none" : "transform 0.25s ease",
        }}
      >
        {children}
      </div>
    </div>
  );
}
