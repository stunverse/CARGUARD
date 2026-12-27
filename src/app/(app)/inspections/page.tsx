import Link from "next/link";
import { Car, Plus, ScanLine } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/yuka/kit";
import { InspectionCard } from "@/components/inspection-card";
import { EmptyState } from "@/components/empty-state";
import { getServerLocale } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import type { InspectionSession, Vehicle } from "@/types";

export const metadata = { title: "Inspections — CarGuard AI" };

export default async function InspectionsListPage() {
  const locale = await getServerLocale();
  const supabase = await createClient();

  const { data: sessions } = await supabase
    .from("inspection_sessions")
    .select("*, vehicles(*)")
    .order("created_at", { ascending: false });

  const list = (sessions ?? []) as (InspectionSession & { vehicles: Vehicle | null })[];

  return (
    <div className="px-5 py-6">
      <PageHeader
        icon={ScanLine}
        tone="red"
        title={t(locale, "list.inspections")}
        right={
          <Link
            href="/inspections/new"
            className="flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(229,9,20,0.35)] transition-transform active:scale-[0.97]"
            style={{ backgroundImage: "linear-gradient(135deg,#FF2A2A,#E50914)" }}
          >
            <Plus className="size-4" /> {t(locale, "list.new")}
          </Link>
        }
      />

      {list.length === 0 ? (
        <EmptyState
          icon={Car}
          title={t(locale, "list.noInspections")}
          description={t(locale, "list.noInspectionsDesc")}
          actionLabel={t(locale, "list.startInspection")}
          actionHref="/inspections/new"
        />
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
          {list.map((s) => (
            <InspectionCard key={s.id} session={s} vehicle={s.vehicles} />
          ))}
        </div>
      )}
    </div>
  );
}
