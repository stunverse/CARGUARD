import Link from "next/link";
import { ArrowLeft, ScanLine, Sparkles, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ReportPreview } from "@/components/report-preview";
import { I18nProvider } from "@/components/i18n-provider";
import { getServerLocale } from "@/lib/i18n-server";
import { t, type Locale } from "@/lib/i18n";
import { getDemoReport } from "@/lib/demo-report";
import { getScenarioReport, SCENARIO_LIST } from "@/lib/demo-scenarios";

export const metadata = {
  title: "Sample report — CarGuard AI",
  description:
    "See a full CarGuard AI inspection report before you buy: AI hidden-damage analysis, engine checks, vehicle history, mileage and market value.",
};

const RED_GRADIENT = "linear-gradient(90deg,#FF2A2A,#E50914)";

export default async function ReportExamplePage({
  searchParams,
}: {
  searchParams: Promise<{ scenario?: string; lang?: string; bare?: string }>;
}) {
  const { scenario, lang, bare } = await searchParams;
  // ?lang=fr|en overrides the cookie locale so the page is fully shareable
  // in either language (data + labels).
  const locale: Locale = lang === "fr" || lang === "en" ? lang : await getServerLocale();
  const report = (scenario && getScenarioReport(scenario, locale)) || getDemoReport(locale);

  // ?bare=1 → clean capture mode: just the report, no header/CTA/switcher.
  // Ideal for screen-recording the example reports for social content.
  if (bare === "1" || bare === "true") {
    return (
      <div className="min-h-screen bg-background">
        <main className="mx-auto w-full max-w-3xl px-5 py-6">
          <I18nProvider locale={locale}>
            <ReportPreview report={report} />
          </I18nProvider>
        </main>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const startHref = user ? "/inspections/new" : "/signup";

  // Build hrefs that preserve the chosen language.
  const href = (s: string, l: Locale) => {
    const params = new URLSearchParams();
    if (s) params.set("scenario", s);
    params.set("lang", l);
    return `/report-example?${params.toString()}`;
  };

  const cleanLabel = locale === "fr" ? "Véhicule sain" : "Clean car";
  const chips = [{ id: "", label: cleanLabel }, ...SCENARIO_LIST.map((s) => ({ id: s.id, label: s.label[locale] }))];

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-3">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> {t(locale, "example.backHome")}
          </Link>
          <div className="flex items-center gap-3">
            {/* FR / EN toggle */}
            <div className="flex overflow-hidden rounded-full border border-[#E5E7EB] text-xs font-semibold">
              {(["fr", "en"] as const).map((l) => (
                <Link
                  key={l}
                  href={href(scenario ?? "", l)}
                  className={
                    "px-3 py-1.5 transition-colors " +
                    (locale === l ? "bg-[#111827] text-white" : "text-muted-foreground hover:bg-secondary")
                  }
                >
                  {l.toUpperCase()}
                </Link>
              ))}
            </div>
            <Link
              href={startHref}
              className="inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(229,9,20,0.4)]"
              style={{ backgroundImage: RED_GRADIENT }}
            >
              <ScanLine className="size-4" aria-hidden /> {t(locale, "example.cta")}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <div
        className="relative overflow-hidden text-white"
        style={{ backgroundImage: "radial-gradient(120% 80% at 50% 0%, rgba(45,212,191,0.28) 0%, rgba(45,212,191,0) 55%), linear-gradient(165deg,#1d2440 0%,#0e1322 72%)" }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "22px 22px" }} />
        <div className="relative mx-auto w-full max-w-3xl px-5 pt-12 pb-20 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-[#5eead4]" style={{ background: "rgba(45,212,191,0.14)", border: "1px solid rgba(45,212,191,0.35)" }}>
            <Sparkles className="size-3.5" aria-hidden /> {t(locale, "example.badge")}
          </span>
          <h1 className="mt-4 text-[30px] font-extrabold leading-[1.1] text-white">{t(locale, "example.title")}</h1>
          <p className="mx-auto mt-2.5 max-w-xl text-[15px] leading-relaxed text-[#aab2c7]">{t(locale, "example.subtitle")}</p>
        </div>
      </div>

      <main className="relative -mt-11 rounded-t-[30px] bg-background shadow-[0_-14px_30px_rgba(0,0,0,0.10)]">
        <div className="mx-auto w-full max-w-3xl px-5 pb-16 pt-6">
          <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-[#d7dae1]" />
          {/* Scenario switcher */}
          <div className="mb-6 flex flex-wrap justify-center gap-2">
            {chips.map((c) => {
              const active = (scenario ?? "") === c.id;
              return (
                <Link
                  key={c.id || "clean"}
                  href={href(c.id, locale)}
                  className={
                    "rounded-full border px-3.5 py-2 text-xs font-bold transition-colors " +
                    (active
                      ? "border-[#E50914] bg-[rgba(229,9,20,0.06)] text-[#E50914] shadow-[0_4px_12px_rgba(229,9,20,0.15)]"
                      : "border-[#E5E7EB] bg-white text-muted-foreground hover:bg-secondary")
                  }
                >
                  {c.label}
                </Link>
              );
            })}
          </div>

          {/* Sample notice */}
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-50 to-[#fff8ec] p-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-500" aria-hidden />
            <p className="text-sm text-amber-900">{t(locale, "example.notice")}</p>
          </div>

          {/* The report (labels + data both in the chosen locale) */}
          <I18nProvider locale={locale}>
            <ReportPreview report={report} />
          </I18nProvider>

          {/* Closing CTA */}
          <div className="mt-10 flex flex-col items-center gap-3 rounded-3xl border border-[#edeff3] bg-white p-8 text-center shadow-[0_10px_30px_rgba(17,24,39,0.07)]">
            <h2 className="text-xl font-extrabold text-foreground">{t(locale, "example.ctaTitle")}</h2>
            <p className="max-w-md text-sm text-muted-foreground">{t(locale, "example.ctaBody")}</p>
            <Link
              href={startHref}
              className="mt-1 inline-flex h-14 items-center justify-center gap-2 rounded-2xl px-8 text-base font-extrabold text-white shadow-[0_16px_40px_rgba(229,9,20,0.4)] transition-transform hover:scale-[1.02]"
              style={{ backgroundImage: RED_GRADIENT }}
            >
              <ScanLine className="size-5" aria-hidden /> {t(locale, "example.cta")}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
