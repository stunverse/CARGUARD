import type { ReactNode } from "react";
import Link from "next/link";
import { Car } from "lucide-react";

/** Premium full-screen auth shell: dark brand gradient + centered white card. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-5"
      style={{
        backgroundImage: "radial-gradient(100% 70% at 50% 0%, rgba(255,42,42,0.26) 0%, rgba(255,42,42,0) 55%), linear-gradient(165deg,#1d2440 0%,#0e1322 72%)",
        paddingTop: "calc(env(safe-area-inset-top) + 1.25rem)",
        paddingBottom: "calc(env(safe-area-inset-bottom) + 1.25rem)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "22px 22px" }}
      />
      <div className="relative w-full max-w-md rounded-[28px] bg-white p-7 shadow-[0_30px_80px_rgba(0,0,0,0.4)]">
        <Link href="/" className="mx-auto mb-5 flex w-fit flex-col items-center gap-2">
          <span
            className="flex size-14 items-center justify-center rounded-2xl text-white"
            style={{ backgroundImage: "linear-gradient(135deg,#FF2A2A,#E50914)", boxShadow: "0 12px 26px rgba(229,9,20,0.45)" }}
          >
            <Car className="size-7" />
          </span>
          <span className="font-display text-lg font-extrabold text-[#111827]">
            CarGuard <span className="text-accent">AI</span>
          </span>
        </Link>
        <h1 className="text-center text-2xl font-extrabold text-[#111827]">{title}</h1>
        {subtitle && <p className="mx-auto mt-1 max-w-xs text-center text-sm text-[#6B7280]">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-5 text-center text-sm text-[#6B7280]">{footer}</div>}
      </div>
    </div>
  );
}
