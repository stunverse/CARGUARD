import { LifeBuoy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, PageHeader, SectionLabel } from "@/components/yuka/kit";
import { Badge } from "@/components/ui/badge";
import { SupportForm } from "@/components/support-form";
import { formatDate } from "@/lib/utils";
import { getServerLocale } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";

export const metadata = { title: "Support — CarGuard AI" };

export default async function SupportPage() {
  const locale = await getServerLocale();
  const FAQ = [
    { q: t(locale, "sup.q1"), a: t(locale, "sup.a1") },
    { q: t(locale, "sup.q2"), a: t(locale, "sup.a2") },
    { q: t(locale, "sup.q3"), a: t(locale, "sup.a3") },
  ];
  const supabase = await createClient();
  const { data: tickets } = await supabase
    .from("support_tickets")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="px-5 py-6">
      <PageHeader icon={LifeBuoy} tone="blue" title={t(locale, "page.support")} />

      <SectionLabel className="mb-2">{t(locale, "sup.faq")}</SectionLabel>
      <Card className="mb-6 space-y-4 p-5">
        {FAQ.map((f) => (
          <div key={f.q}>
            <p className="font-bold text-[#111827]">{f.q}</p>
            <p className="text-sm text-[#6B7280]">{f.a}</p>
          </div>
        ))}
      </Card>

      <SectionLabel className="mb-2">{t(locale, "sup.contact")}</SectionLabel>
      <Card className="mb-6 p-5">
        <SupportForm />
      </Card>

      {tickets && tickets.length > 0 && (
        <>
          <SectionLabel className="mb-2">{t(locale, "sup.yourTickets")}</SectionLabel>
          <Card className="space-y-3 p-5">
            {tickets.map((ticket) => (
              <div key={ticket.id} className="flex items-center justify-between border-b border-[#eef0f4] pb-2 last:border-0">
                <div>
                  <p className="text-sm font-bold text-[#111827]">{ticket.subject}</p>
                  <p className="text-xs text-[#9AA3AF]">{formatDate(ticket.created_at)}</p>
                </div>
                <Badge variant="outline">{ticket.status.replaceAll("_", " ")}</Badge>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
