import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// POST /api/webhooks/revenuecat
// Configure in RevenueCat → Integrations → Webhooks:
//   URL: https://<domain>/api/webhooks/revenuecat
//   Authorization header value: <REVENUECAT_WEBHOOK_SECRET>
// The app must configure RevenueCat with appUserID = the Supabase user id so
// events map back to the account.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLATFORM: Record<string, string> = {
  APP_STORE: "ios", MAC_APP_STORE: "ios", PLAY_STORE: "android", STRIPE: "web", AMAZON: "android",
};

export async function POST(request: NextRequest) {
  const secret = process.env.REVENUECAT_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ received: false, reason: "not_configured" });

  const auth = request.headers.get("authorization") ?? "";
  if (auth !== secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const event = body?.event;
  const appUserId: string = event?.app_user_id ?? "";
  if (!event || !UUID_RE.test(appUserId)) {
    // Anonymous or malformed id — nothing to map. Acknowledge so RC stops retrying.
    return NextResponse.json({ received: true, mapped: false });
  }

  const type: string = event.type ?? "";
  const now = Date.now();
  const expMs: number | null = typeof event.expiration_at_ms === "number" ? event.expiration_at_ms : null;
  const isTrial = event.period_type === "TRIAL";
  const platform = PLATFORM[event.store] ?? null;

  const row: Record<string, unknown> = {
    user_id: appUserId,
    provider: "revenuecat",
    platform,
    rc_app_user_id: appUserId,
    store_product_id: event.product_id ?? null,
    current_period_end: expMs ? new Date(expMs).toISOString() : null,
  };

  if (type === "EXPIRATION" || type === "SUBSCRIPTION_PAUSED") {
    row.status = "canceled";
    row.plan_name = "free";
  } else if (type === "CANCELLATION") {
    // Auto-renew turned off; access remains until period end.
    row.cancel_at_period_end = true;
    row.status = expMs && expMs > now ? "active" : "canceled";
    row.plan_name = expMs && expMs > now ? "pro" : "free";
  } else {
    // INITIAL_PURCHASE, RENEWAL, UNCANCELLATION, PRODUCT_CHANGE, TRANSFER, etc.
    row.status = isTrial ? "trialing" : "active";
    row.plan_name = "pro";
    row.cancel_at_period_end = false;
    if (isTrial && expMs) row.trial_ends_at = new Date(expMs).toISOString();
  }

  const admin = createAdminClient();
  const { error } = await admin.from("subscriptions").upsert(row, { onConflict: "user_id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ received: true, mapped: true });
}
