import Link from "next/link";
import { FileText, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, IconChip, PageHeader } from "@/components/yuka/kit";
import { EmptyState } from "@/components/empty-state";
import { RiskLevelBadge } from "@/components/risk-indicators";
import { formatDate, vehicleLabel } from "@/lib/utils";
import { getServerLocale } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import type { FinalReport } from "@/types";

export const metadata = { title: "Reports — CarGuard AI" };

export default async function ReportsPage() {
  const locale = await getServerLocale();
  const supabase = await createClient();

  const { data: reports } = await supabase
    .from("inspection_reports")
    .select("id, inspection_session_id, report_content, created_at")
    .order("created_at", { ascending: false });

  const list = reports ?? [];

  return (
    <div className="px-5 py-6">
      <PageHeader icon={FileText} tone="red" title={t(locale, "list.reports")} />

      {list.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t(locale, "list.noReports")}
          description={t(locale, "list.noReportsDesc")}
          actionLabel={t(locale, "list.startInspection")}
          actionHref="/inspections/new"
        />
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
          {list.map((r) => {
            const content = r.report_content as FinalReport | null;
            return (
              <Link key={r.id} href={`/inspections/${r.inspection_session_id}/report`}>
                <Card className="flex items-center gap-3 p-4 transition-transform active:scale-[0.99]">
                  <IconChip icon={FileText} tone="red" size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-[#111827]">
                      {content ? vehicleLabel(content.vehicle) : t(locale, "list.reportFallback")}
                    </p>
                    <p className="text-xs text-[#9AA3AF]">{formatDate(r.created_at)}</p>
                    {content && (
                      <div className="mt-1">
                        <RiskLevelBadge level={content.summary.risk_level} />
                      </div>
                    )}
                  </div>
                  {content && (
                    <span className="text-right">
                      <span className="block font-display text-xl font-extrabold text-[#111827]">
                        {content.scores.global_score}
                      </span>
                      <span className="text-xs text-[#9AA3AF]">/100</span>
                    </span>
                  )}
                  <ChevronRight className="size-5 text-[#c6ccd6]" aria-hidden />
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
