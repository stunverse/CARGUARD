// =====================================================================
// CarGuard AI — Subscription entitlement
//
// "Abonnement obligatoire" model. Enforcement is behind a flag so the app
// keeps working while store products are being set up: flip
// ENFORCE_SUBSCRIPTION=true once Apple/Google (via RevenueCat) are live.
//
// Entitlement sources, unified:
//   • RevenueCat (iOS/Android IAP, and web billing) → subscriptions row
//   • Stripe (web) → subscriptions row
// A user is entitled when their subscription is active/trialing and not
// expired, OR a store trial window is still open. Admins are always entitled.
// =====================================================================

import type { SupabaseClient } from "@supabase/supabase-js";

export function subscriptionEnforced(): boolean {
  return process.env.ENFORCE_SUBSCRIPTION === "true";
}

export interface Entitlement {
  entitled: boolean;
  plan: string;
  status: string | null;
  periodEnd: string | null;
  trialEndsAt: string | null;
  provider: string | null;
  platform: string | null;
  enforced: boolean;
}

const FREE: Omit<Entitlement, "enforced"> = {
  entitled: false, plan: "free", status: null, periodEnd: null,
  trialEndsAt: null, provider: null, platform: null,
};

export async function getEntitlement(
  supabase: SupabaseClient,
  userId: string,
): Promise<Entitlement> {
  const enforced = subscriptionEnforced();

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("plan_name,status,current_period_end,trial_ends_at,provider,platform")
    .eq("user_id", userId)
    .maybeSingle();

  const now = Date.now();
  const statusOk = sub ? ["active", "trialing"].includes(sub.status) : false;
  const periodOk = !sub?.current_period_end || Date.parse(sub.current_period_end) > now;
  const trialOk = !!sub?.trial_ends_at && Date.parse(sub.trial_ends_at) > now;
  const realEntitled = Boolean((statusOk && periodOk) || trialOk);

  return {
    // When enforcement is OFF everyone is treated as entitled (nothing breaks).
    entitled: enforced ? realEntitled : true,
    plan: realEntitled && sub ? sub.plan_name : FREE.plan,
    status: sub?.status ?? null,
    periodEnd: sub?.current_period_end ?? null,
    trialEndsAt: sub?.trial_ends_at ?? null,
    provider: sub?.provider ?? null,
    platform: sub?.platform ?? null,
    enforced,
  };
}

async function isAdmin(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await supabase.from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return Boolean(data?.is_admin);
}

export interface Gate {
  blocked: boolean;
  status?: number;
  code?: "auth_required" | "subscription_required";
}

// Gate for the daily tools (diagnose / devis / repair estimate).
// No-op when enforcement is off, so public usage is unaffected until launch.
export async function gateDailyTool(supabase: SupabaseClient): Promise<Gate> {
  if (!subscriptionEnforced()) return { blocked: false };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { blocked: true, status: 401, code: "auth_required" };
  if (await isAdmin(supabase, user.id)) return { blocked: false };
  const ent = await getEntitlement(supabase, user.id);
  if (!ent.entitled) return { blocked: true, status: 402, code: "subscription_required" };
  return { blocked: false };
}
