import { Settings as SettingsIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/settings-form";
import { LanguageSwitcher } from "@/components/language-switcher";
import { PageHeader } from "@/components/yuka/kit";
import { getServerLocale } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import type { Profile } from "@/types";

export const metadata = { title: "Settings — CarGuard AI" };

export default async function SettingsPage() {
  const locale = await getServerLocale();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user!.id)
    .single();

  return (
    <div className="px-5 py-6">
      <PageHeader icon={SettingsIcon} tone="dark" title={t(locale, "page.settings")} right={<LanguageSwitcher />} />
      <SettingsForm profile={(profile ?? { email: user!.email }) as Partial<Profile>} />
    </div>
  );
}
