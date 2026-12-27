import { CreditCard } from "lucide-react";
import { CreditsPanel } from "@/components/credits-panel";
import { PageHeader } from "@/components/yuka/kit";
import { getServerLocale } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";

export const metadata = { title: "Billing — CarGuard AI" };

export default async function BillingPage() {
  const locale = await getServerLocale();
  return (
    <div className="px-5 py-6">
      <PageHeader icon={CreditCard} tone="dark" title={t(locale, "bill.title")} subtitle={t(locale, "bill.subtitle")} />
      <CreditsPanel />
    </div>
  );
}
