import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getEntitlement, subscriptionEnforced } from "@/lib/billing/entitlement";

export const runtime = "nodejs";

// GET /api/billing/entitlement — current user's access state (for the paywall).
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({
      entitled: !subscriptionEnforced(),
      authenticated: false,
      enforced: subscriptionEnforced(),
    });
  }
  const ent = await getEntitlement(supabase, user.id);
  return NextResponse.json({ ...ent, authenticated: true });
}
