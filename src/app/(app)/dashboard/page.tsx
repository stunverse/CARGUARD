import Link from "next/link";
import { ChevronRight, ScanLine, Activity, ReceiptText, Wrench, Car, Mic, Camera, Clock, Plus, BellRing } from "lucide-react";
import { LogoMark } from "@/components/mobile/logo-mark";
import { Greeting } from "@/components/dashboard/greeting";
import { getServerLocale } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "CarGuard AI" };

type Kind = "symptom" | "audio" | "photo" | "devis" | "repair_estimate";
const KIND_ICON: Record<Kind, React.ComponentType<{ className?: string }>> = {
  symptom: Activity,
  audio: Mic,
  photo: Camera,
  devis: ReceiptText,
  repair_estimate: Wrench,
};
const REMINDER_LABEL: Record<string, { fr: string; en: string }> = {
  ct: { fr: "Contrôle technique", en: "Roadworthiness test" },
  vidange: { fr: "Vidange", en: "Oil change" },
  distribution: { fr: "Distribution", en: "Timing belt" },
  freins: { fr: "Freins", en: "Brakes" },
  pneus: { fr: "Pneus", en: "Tyres" },
  revision: { fr: "Révision", en: "Service" },
  assurance: { fr: "Assurance", en: "Insurance" },
  autre: { fr: "Entretien", en: "Maintenance" },
};

export default async function DashboardPage() {
  const locale = await getServerLocale();
  const fr = locale.startsWith("fr");
  const title = t(locale, "home.hero.title").split("\n");

  // Personalize the home from the user's own data (RLS-scoped). Best-effort:
  // locally (no Supabase env) or signed-out, it renders the generic home.
  let firstName: string | null = null;
  let vehicle: { make: string | null; model: string | null; year: number | null; nickname: string | null } | null = null;
  let recent: { id: string; kind: Kind; title: string | null; created_at: string }[] = [];
  let reminder: { type: string; title: string | null; due_date: string | null } | null = null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const [profileRes, vehRes, histRes, remRes] = await Promise.all([
        supabase.from("profiles").select("first_name").maybeSingle(),
        supabase.from("owner_vehicles").select("make, model, year, nickname, is_primary")
          .order("is_primary", { ascending: false }).order("created_at", { ascending: true }).limit(1),
        supabase.from("diagnosis_history").select("id, kind, title, created_at")
          .order("created_at", { ascending: false }).limit(3),
        supabase.from("maintenance_reminders").select("type, title, due_date, status")
          .eq("status", "pending").order("due_date", { ascending: true, nullsFirst: false }).limit(1),
      ]);
      firstName = profileRes.data?.first_name ?? null;
      vehicle = vehRes.data?.[0] ?? null;
      recent = (histRes.data as typeof recent) ?? [];
      reminder = remRes.data?.[0] ?? null;
    }
  } catch {
    /* unconfigured / signed-out → generic home */
  }

  const vehicleLabel = vehicle
    ? (vehicle.nickname || [vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" "))
    : null;

  const tools = [
    { href: "/diagnostic", icon: Activity, tone: "#FF2A2A", label: fr ? "Diagnostic" : "Diagnose", desc: fr ? "Identifier une panne" : "Spot a fault" },
    { href: "/devis", icon: ReceiptText, tone: "#ff9f1a", label: fr ? "Vérifier un devis" : "Check a quote", desc: fr ? "Trop cher ?" : "Overpriced?" },
    { href: "/repair-estimate", icon: Wrench, tone: "#5b8cff", label: fr ? "Prix réparation" : "Repair price", desc: fr ? "Le prix juste" : "The fair price" },
    { href: "/garage", icon: Car, tone: "#17c964", label: fr ? "Mon véhicule" : "My vehicle", desc: fr ? "Mon garage" : "My garage" },
  ];

  const relDate = (iso: string) => {
    const d = new Date(iso);
    const today = new Date();
    const y = new Date();
    y.setDate(today.getDate() - 1);
    const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
    if (same(d, today)) return fr ? "Aujourd'hui" : "Today";
    if (same(d, y)) return fr ? "Hier" : "Yesterday";
    return d.toLocaleDateString(fr ? "fr-FR" : "en-US", { day: "numeric", month: "short" });
  };

  return (
    <div className="min-h-[calc(100vh-7rem)]">
      {/* Hero — bleeds up behind the status bar on installed apps, content padded below the notch */}
      <div
        className="relative overflow-hidden px-5 pb-20 text-white"
        style={{
          backgroundImage: "radial-gradient(90% 60% at 80% 0%, rgba(255,42,42,0.28) 0%, rgba(255,42,42,0) 55%), linear-gradient(165deg,#1d2440 0%,#0e1322 78%)",
          marginTop: "calc(-1 * env(safe-area-inset-top))",
          paddingTop: "calc(env(safe-area-inset-top) + 1.5rem)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "22px 22px" }}
        />
        <header className="relative flex items-center justify-center lg:hidden">
          <LogoMark href={null} />
        </header>
        <div className="relative mt-5">
          <Greeting name={firstName} fr={fr} />
          <h1 className="mt-1 font-display text-[30px] font-extrabold leading-[1.1] tracking-tight">
            {title.map((line, i) => (
              <span key={i}>
                {line}
                {i < title.length - 1 && <br />}
              </span>
            ))}
          </h1>
          <p className="mt-2 max-w-xs text-[14px] leading-snug text-white/70">{t(locale, "home.hero.subtitle")}</p>

          {/* Current vehicle chip */}
          <Link
            href="/garage"
            className="relative mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[13px] font-bold backdrop-blur transition-transform active:scale-[0.98]"
          >
            {vehicleLabel ? (
              <>
                <Car className="size-4 text-white/70" /> {vehicleLabel}
              </>
            ) : (
              <>
                <Plus className="size-4 text-white/70" /> {fr ? "Ajoute ton véhicule" : "Add your vehicle"}
              </>
            )}
          </Link>
        </div>
      </div>

      {/* Sheet */}
      <div className="relative -mt-11 rounded-t-[30px] bg-[#f6f7f9] px-5 pb-10 pt-3">
        <div className="mx-auto mb-5 h-1.5 w-11 rounded-full bg-[#dfe3ea]" />

        {/* Next maintenance reminder */}
        {reminder && (
          <Link
            href="/garage"
            className="mb-3 flex items-center gap-3 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-[#fff8ec] p-3.5 transition-transform active:scale-[0.99]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-600">
              <BellRing className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-extrabold uppercase tracking-wide text-amber-600">{fr ? "Prochain entretien" : "Next maintenance"}</span>
              <span className="block truncate text-sm font-bold text-[#111827]">
                {reminder.title || (REMINDER_LABEL[reminder.type]?.[fr ? "fr" : "en"] ?? reminder.type)}
                {reminder.due_date ? ` · ${new Date(reminder.due_date).toLocaleDateString(fr ? "fr-FR" : "en-US", { day: "numeric", month: "long" })}` : ""}
              </span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-amber-400" />
          </Link>
        )}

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

        {/* Recent activity — continue where you left off */}
        {recent.length > 0 && (
          <>
            <div className="mb-3 mt-7 flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#9AA3AF]">{fr ? "Reprendre" : "Pick up where you left off"}</p>
              <Link href="/history" className="text-xs font-bold text-[#e5114e]">{fr ? "Tout voir" : "See all"}</Link>
            </div>
            <div className="space-y-2">
              {recent.map((e) => {
                const Icon = KIND_ICON[e.kind] ?? Clock;
                return (
                  <Link
                    key={e.id}
                    href="/history"
                    className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_8px_22px_rgba(17,24,39,0.05)] transition-transform active:scale-[0.99]"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f1f3f7] text-[#2a3350]">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold text-[#111827]">{e.title || (fr ? "Analyse" : "Analysis")}</span>
                    <span className="shrink-0 text-[11px] text-[#9aa3af]">{relDate(e.created_at)}</span>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
