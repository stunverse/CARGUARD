import Link from "next/link";
import { ChevronRight, ScanLine, Activity, ReceiptText, Wrench, Car } from "lucide-react";
import { LogoMark } from "@/components/mobile/logo-mark";
import { getServerLocale } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";

export const metadata = { title: "CarGuard AI" };

export default async function DashboardPage() {
  const locale = await getServerLocale();
  const fr = locale.startsWith("fr");
  const title = t(locale, "home.hero.title").split("\n");

  const tools = [
    { href: "/diagnostic", icon: Activity, tone: "#FF2A2A", label: fr ? "Diagnostic" : "Diagnose", desc: fr ? "Identifier une panne" : "Spot a fault" },
    { href: "/devis", icon: ReceiptText, tone: "#ff9f1a", label: fr ? "Vérifier un devis" : "Check a quote", desc: fr ? "Trop cher ?" : "Overpriced?" },
    { href: "/repair-estimate", icon: Wrench, tone: "#5b8cff", label: fr ? "Prix réparation" : "Repair price", desc: fr ? "Le prix juste" : "The fair price" },
    { href: "/garage", icon: Car, tone: "#17c964", label: fr ? "Mon véhicule" : "My vehicle", desc: fr ? "Mon garage" : "My garage" },
  ];

  return (
    <div className="min-h-[calc(100vh-7rem)]">
      {/* Hero */}
      <div
        className="relative overflow-hidden px-5 pb-20 pt-6 text-white"
        style={{ backgroundImage: "radial-gradient(90% 60% at 80% 0%, rgba(255,42,42,0.28) 0%, rgba(255,42,42,0) 55%), linear-gradient(165deg,#1d2440 0%,#0e1322 78%)" }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "22px 22px" }}
        />
        <header className="relative flex items-center justify-center lg:hidden">
          <LogoMark href={null} />
        </header>
        <div className="relative mt-5">
          <p className="text-sm font-bold text-white/55">{fr ? "Bonjour 👋" : "Welcome 👋"}</p>
          <h1 className="mt-1 font-display text-[30px] font-extrabold leading-[1.1] tracking-tight">
            {title.map((line, i) => (
              <span key={i}>
                {line}
                {i < title.length - 1 && <br />}
              </span>
            ))}
          </h1>
          <p className="mt-2 max-w-xs text-[14px] leading-snug text-white/70">{t(locale, "home.hero.subtitle")}</p>
        </div>
      </div>

      {/* Sheet */}
      <div className="relative -mt-11 rounded-t-[30px] bg-[#f6f7f9] px-5 pb-10 pt-3">
        <div className="mx-auto mb-5 h-1.5 w-11 rounded-full bg-[#dfe3ea]" />

        {/* Pre-purchase inspection — flagship CTA */}
        <Link
          href="/inspections/new"
          className="relative block overflow-hidden rounded-[26px] p-5 text-white shadow-[0_18px_40px_rgba(229,9,20,0.32)] transition-transform active:scale-[0.99]"
          style={{ backgroundImage: "linear-gradient(135deg,#FF2A2A 0%,#E50914 48%,#B00008 100%)" }}
        >
          <span aria-hidden className="pointer-events-none absolute -right-8 -top-10 size-40 rounded-full bg-white/10" />
          <div className="relative flex items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <ScanLine className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-extrabold">{t(locale, "home.start")}</p>
              <p className="text-[13px] text-white/80">{t(locale, "home.caption")}</p>
            </div>
            <ChevronRight className="size-6 opacity-90" />
          </div>
        </Link>

        {/* Everyday tools */}
        <p className="mb-3 mt-7 text-xs font-extrabold uppercase tracking-wider text-[#9AA3AF]">
          {fr ? "Outils du quotidien" : "Everyday tools"}
        </p>
        <div className="grid grid-cols-2 gap-3">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="rounded-3xl bg-white p-4 shadow-[0_10px_30px_rgba(17,24,39,0.06)] transition-transform active:scale-[0.98]"
              >
                <span
                  className="flex size-11 items-center justify-center rounded-2xl text-white"
                  style={{ backgroundImage: `linear-gradient(135deg,${tool.tone},${tool.tone}cc)`, boxShadow: `0 10px 22px ${tool.tone}44` }}
                >
                  <Icon className="size-5" />
                </span>
                <p className="mt-3 font-extrabold text-[#111827]">{tool.label}</p>
                <p className="text-[13px] text-[#6B7280]">{tool.desc}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
