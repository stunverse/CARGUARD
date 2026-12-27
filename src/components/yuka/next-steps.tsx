"use client";

// Proactive guidance — after a result, the obvious next move. Keeps the user
// in a flow (diagnose → price → check the quote → negotiate) instead of a
// dead-end result screen.

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { haptic } from "@/lib/haptic";

export interface NextStep {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc?: string;
}

export function NextSteps({ items, locale }: { items: NextStep[]; locale: "en" | "fr" }) {
  if (!items.length) return null;
  const fr = locale === "fr";
  return (
    <div className="rounded-[20px] border border-[#e7ebf2] bg-white p-4">
      <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#9aa3af]">
        {fr ? "Et maintenant ?" : "What's next?"}
      </p>
      <div className="space-y-2">
        {items.map((s) => (
          <Link
            key={s.href + s.title}
            href={s.href}
            onClick={() => haptic(6)}
            className="flex items-center gap-3 rounded-2xl bg-[#f6f8fb] p-3 transition-transform active:scale-[0.99]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#2a3350] shadow-sm">
              <s.icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#111827]">{s.title}</span>
              {s.desc && <span className="mt-0.5 block text-xs leading-snug text-[#6B7280]">{s.desc}</span>}
            </span>
            <ChevronRight className="size-5 shrink-0 text-[#c2c8d2]" />
          </Link>
        ))}
      </div>
    </div>
  );
}
