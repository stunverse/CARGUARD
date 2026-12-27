import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/billing/entitlement";
import { SubscribeClient } from "./subscribe-client";

export const metadata = { title: "Abonnement — CarGuard" };

export default async function SubscribePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const ent = await getEntitlement(supabase, user.id);

  return (
    <SubscribeClient
      userId={user.id}
      entitled={ent.entitled && ent.enforced ? true : ent.plan !== "free"}
      plan={ent.plan}
      trialEndsAt={ent.trialEndsAt}
    />
  );
}
