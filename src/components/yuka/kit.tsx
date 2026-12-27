import type { ComponentType, ReactNode, CSSProperties } from "react";
import { haptic } from "@/lib/haptic";

/**
 * CarGuard premium UI kit — shared building blocks so every page speaks the
 * same visual language: dark gradient hero, overlapping sheet, depth cards,
 * gradient chips/CTA. Presentational only (no hooks) → usable in server and
 * client pages alike.
 */

const DARK = "linear-gradient(165deg,#1d2440 0%,#0e1322 72%)";

export function Screen({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`min-h-screen bg-[#eef1f5] ${className}`}>{children}</div>;
}

export function Hero({
  glow = "#FF2A2A",
  badge,
  title,
  subtitle,
  children,
  top,
  tight,
}: {
  glow?: string;
  badge?: { icon?: ComponentType<{ className?: string }>; label: string };
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  top?: ReactNode;
  tight?: boolean;
}) {
  const BadgeIcon = badge?.icon;
  return (
    <div
      className="relative overflow-hidden text-white"
      style={{
        backgroundImage: `radial-gradient(120% 80% at 50% 0%, ${glow}40 0%, ${glow}00 55%), ${DARK}`,
      }}
    >
      {/* subtle grid sheen */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "22px 22px" }}
      />
      <div
        className={`relative mx-auto w-full max-w-xl px-5 ${tight ? "pb-16" : "pb-20"} text-center`}
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 3.5rem)" }}
      >
        {top && <div className="mb-4 flex justify-center">{top}</div>}
        {badge && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
            style={{ background: `${glow}24`, color: "#fff", border: `1px solid ${glow}4d` }}
          >
            {BadgeIcon && <BadgeIcon className="size-3.5" />} {badge.label}
          </span>
        )}
        <h1 className="mt-4 text-[28px] font-extrabold leading-[1.1] text-white">{title}</h1>
        {subtitle && <p className="mx-auto mt-2.5 max-w-sm text-[15px] leading-relaxed text-[#aab2c7]">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

export function Sheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className="relative -mt-11 rounded-t-[30px] bg-[#eef1f5] shadow-[0_-14px_30px_rgba(0,0,0,0.10)]">
      <div className={`mx-auto w-full max-w-xl px-5 pb-28 pt-5 ${className}`}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#d7dae1]" />
        {children}
      </div>
    </div>
  );
}

export function Card({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`rounded-[22px] bg-white shadow-[0_10px_30px_rgba(17,24,39,0.07),0_2px_6px_rgba(17,24,39,0.04)] ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

const CHIP_GRADIENTS: Record<string, { bg: string; glow: string }> = {
  red: { bg: "linear-gradient(135deg,#FF5A5A,#E50914)", glow: "rgba(229,9,20,.4)" },
  dark: { bg: "linear-gradient(135deg,#2b3450,#141a2e)", glow: "rgba(20,26,46,.35)" },
  green: { bg: "linear-gradient(135deg,#2ee07f,#12a150)", glow: "rgba(18,161,80,.38)" },
  orange: { bg: "linear-gradient(135deg,#ffb454,#ff9f1a)", glow: "rgba(255,159,26,.42)" },
  blue: { bg: "linear-gradient(135deg,#5b8cff,#2d5bff)", glow: "rgba(45,91,255,.38)" },
};

export function IconChip({
  icon: Icon,
  tone = "dark",
  size = 50,
  className = "",
}: {
  icon: ComponentType<{ className?: string }>;
  tone?: keyof typeof CHIP_GRADIENTS;
  size?: number;
  className?: string;
}) {
  const g = CHIP_GRADIENTS[tone];
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-[15px] text-white ${className}`}
      style={{ width: size, height: size, backgroundImage: g.bg, boxShadow: `0 10px 22px ${g.glow}` }}
    >
      <Icon className="size-[55%]" />
    </span>
  );
}

export function GradientButton({
  children,
  tone = "red",
  className = "",
  style,
  onClick,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "red" | "dark" }) {
  const bg = tone === "red" ? "linear-gradient(135deg,#FF2A2A,#E50914)" : "linear-gradient(135deg,#2b3450,#111827)";
  const glow = tone === "red" ? "rgba(229,9,20,.42)" : "rgba(17,24,39,.3)";
  return (
    <button
      {...rest}
      onClick={(e) => {
        if (!rest.disabled) haptic();
        onClick?.(e);
      }}
      className={`flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-extrabold text-white transition-transform active:translate-y-px active:scale-[0.985] disabled:opacity-60 ${className}`}
      style={{ backgroundImage: bg, boxShadow: `0 16px 34px ${glow}`, ...style }}
    >
      {children}
    </button>
  );
}

export function PageHeader({
  title,
  subtitle,
  icon,
  tone = "red",
  right,
  className = "",
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  tone?: keyof typeof CHIP_GRADIENTS;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-5 flex items-start justify-between gap-3 ${className}`}>
      <div className="flex items-center gap-3">
        {icon && <IconChip icon={icon} tone={tone} size={44} />}
        <div>
          <h1 className="font-display text-[26px] font-extrabold leading-tight text-[#111827]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-[#6B7280]">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

export function SectionLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`px-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#9aa3af] ${className}`}>
      {children}
    </p>
  );
}

/** Premium input/select className — pair with <input className={fieldClass}>. */
export const fieldClass =
  "h-12 w-full rounded-xl border border-[#e6e9ef] bg-white px-3.5 text-base text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.04)] outline-none transition focus:border-[#E50914] focus:shadow-[0_0_0_3px_rgba(229,9,20,0.12)]";
