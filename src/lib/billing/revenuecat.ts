// =====================================================================
// CarGuard AI — RevenueCat (Apple IAP / Google Play Billing) client layer.
// Native only (iOS/Android via Capacitor). All imports are dynamic so the
// web build never evaluates native code. Web billing stays on Stripe.
//
// Required env (public SDK keys — safe to expose):
//   NEXT_PUBLIC_RC_IOS_KEY, NEXT_PUBLIC_RC_ANDROID_KEY
//   NEXT_PUBLIC_RC_ENTITLEMENT (default "pro")
// =====================================================================

const ENTITLEMENT = process.env.NEXT_PUBLIC_RC_ENTITLEMENT || "pro";

export async function isNative(): Promise<boolean> {
  try {
    const { Capacitor } = await import("@capacitor/core");
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

async function platformKey(): Promise<string | null> {
  const { Capacitor } = await import("@capacitor/core");
  const p = Capacitor.getPlatform();
  if (p === "ios") return process.env.NEXT_PUBLIC_RC_IOS_KEY || null;
  if (p === "android") return process.env.NEXT_PUBLIC_RC_ANDROID_KEY || null;
  return null;
}

let configured = false;

// Configure RevenueCat with the signed-in user's id as the app user id, so
// the webhook can map entitlements back to the Supabase account.
export async function initRevenueCat(appUserId: string): Promise<boolean> {
  if (!(await isNative()) || configured) return configured;
  const apiKey = await platformKey();
  if (!apiKey) return false;
  const { Purchases, LOG_LEVEL } = await import("@revenuecat/purchases-capacitor");
  await Purchases.setLogLevel({ level: LOG_LEVEL.WARN });
  await Purchases.configure({ apiKey, appUserID: appUserId });
  configured = true;
  return true;
}

export interface PlanOffer {
  identifier: string;
  priceString: string;
  title: string;
  period: string | null;
}

// The current offering's available packages, normalized for the paywall UI.
export async function getOffers(): Promise<PlanOffer[]> {
  if (!(await isNative())) return [];
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const offerings = await Purchases.getOfferings();
  const current = offerings.current;
  if (!current) return [];
  return current.availablePackages.map((p) => ({
    identifier: p.identifier,
    priceString: p.product.priceString,
    title: p.product.title,
    period: p.product.subscriptionPeriod ?? null,
  }));
}

// Purchase the package with the given identifier from the current offering.
export async function purchase(identifier: string): Promise<boolean> {
  if (!(await isNative())) return false;
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const offerings = await Purchases.getOfferings();
  const pkg = offerings.current?.availablePackages.find((p) => p.identifier === identifier)
    ?? offerings.current?.availablePackages[0];
  if (!pkg) return false;
  const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg });
  return Boolean(customerInfo.entitlements.active[ENTITLEMENT]);
}

export async function restore(): Promise<boolean> {
  if (!(await isNative())) return false;
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const { customerInfo } = await Purchases.restorePurchases();
  return Boolean(customerInfo.entitlements.active[ENTITLEMENT]);
}

export async function hasActiveEntitlement(): Promise<boolean> {
  if (!(await isNative())) return false;
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const { customerInfo } = await Purchases.getCustomerInfo();
  return Boolean(customerInfo.entitlements.active[ENTITLEMENT]);
}
