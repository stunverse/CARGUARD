// =====================================================================
// CarGuard AI — Cheaper-part finder
//
// Builds deep-link "compare price" URLs to car-parts retailers, pre-filled
// with the vehicle + part. Locale-aware: US retailers for English users,
// French retailers for French users. Affiliate wrapping (Amazon Associates,
// eBay Partner Network, Awin) is applied when the matching public env var is
// set, so links earn commission without changing the UI.
//
// Uses official search URLs only (no scraping). Client-safe.
// =====================================================================

import { REPAIR_OPERATIONS } from "@/lib/repair/operations";

export interface PartTerms {
  en: string;
  fr: string;
}
export interface LookupVehicle {
  make?: string | null;
  model?: string | null;
  year?: number | string | null;
}
export interface RetailerLink {
  key: string;
  name: string;
  url: string;
  /** Accent tone for the chip. */
  tone: "amazon" | "ebay" | "shop" | "oscaro" | "auto";
}

// Public affiliate IDs (safe to expose — they live in outbound URLs anyway).
const AMZ = process.env.NEXT_PUBLIC_AMAZON_ASSOC_TAG || "";
const AMZ_FR = process.env.NEXT_PUBLIC_AMAZON_ASSOC_TAG_FR || AMZ;
const EBAY_CAMPID = process.env.NEXT_PUBLIC_EBAY_CAMPID || "";
const AWIN_AFFID = process.env.NEXT_PUBLIC_AWIN_AFFID || "";

function buildQuery(v: LookupVehicle, term: string): string {
  return [v.year, v.make, v.model, term].filter(Boolean).join(" ").trim();
}

function withAmazonTag(url: string, locale: "en" | "fr"): string {
  const tag = locale === "fr" ? AMZ_FR : AMZ;
  if (!tag) return url;
  return url + (url.includes("?") ? "&" : "?") + "tag=" + encodeURIComponent(tag);
}
function withEbay(url: string): string {
  if (!EBAY_CAMPID) return url;
  // EPN "mpre" wrap works across eBay sites with a single campaign id.
  return `https://rover.ebay.com/rover/1/711-53200-19255-0/1?mpre=${encodeURIComponent(url)}&campid=${encodeURIComponent(EBAY_CAMPID)}&toolid=10001`;
}
function withAwin(url: string, mid?: number): string {
  if (!AWIN_AFFID || !mid) return url;
  return `https://www.awin1.com/cread.php?awinmid=${mid}&awinaffid=${encodeURIComponent(AWIN_AFFID)}&ued=${encodeURIComponent(url)}`;
}

/**
 * Resolve the EN/FR search terms for a part. Prefers an exact repair-operation
 * match (which carries curated bilingual labels); otherwise reuses the label
 * for both languages.
 */
export function termsForLabel(label: string): PartTerms {
  const l = label.trim().toLowerCase();
  const op =
    REPAIR_OPERATIONS.find((o) => o.label.fr.toLowerCase() === l || o.label.en.toLowerCase() === l) ||
    REPAIR_OPERATIONS.find((o) => l.includes(o.label.fr.toLowerCase()) || o.label.fr.toLowerCase().includes(l));
  return op ? { en: op.label.en, fr: op.label.fr } : { en: label, fr: label };
}

export function termsForOperation(code: string): PartTerms | null {
  const op = REPAIR_OPERATIONS.find((o) => o.code === code);
  return op ? { en: op.label.en, fr: op.label.fr } : null;
}

export function retailersFor(locale: "en" | "fr", vehicle: LookupVehicle, terms: PartTerms): RetailerLink[] {
  const term = locale === "fr" ? terms.fr : terms.en;
  const query = buildQuery(vehicle, term);
  const q = encodeURIComponent(query);

  if (locale === "fr") {
    return [
      { key: "oscaro", name: "Oscaro", tone: "oscaro", url: withAwin(`https://www.oscaro.com/recherche?q=${q}`) },
      { key: "mister", name: "Mister-Auto", tone: "auto", url: withAwin(`https://www.mister-auto.com/recherche/?text=${q}`) },
      { key: "autodoc", name: "Autodoc", tone: "auto", url: withAwin(`https://www.autodoc.fr/recherche?keyword=${q}`) },
      { key: "amazon", name: "Amazon", tone: "amazon", url: withAmazonTag(`https://www.amazon.fr/s?k=${q}`, "fr") },
      { key: "ebay", name: "eBay", tone: "ebay", url: withEbay(`https://www.ebay.fr/sch/i.html?_nkw=${q}`) },
      { key: "shop", name: "Comparer (Google)", tone: "shop", url: `https://www.google.com/search?tbm=shop&gl=fr&q=${q}` },
    ];
  }

  return [
    { key: "amazon", name: "Amazon", tone: "amazon", url: withAmazonTag(`https://www.amazon.com/s?k=${q}`, "en") },
    { key: "ebay", name: "eBay Motors", tone: "ebay", url: withEbay(`https://www.ebay.com/sch/i.html?_nkw=${q}`) },
    { key: "autozone", name: "AutoZone", tone: "auto", url: `https://www.autozone.com/searchresult?searchText=${q}` },
    { key: "carparts", name: "CarParts.com", tone: "auto", url: `https://www.carparts.com/search?q=${q}` },
    { key: "advance", name: "Advance Auto", tone: "auto", url: `https://shop.advanceautoparts.com/web/SearchResults?searchTerm=${q}` },
    { key: "shop", name: "Compare (Google)", tone: "shop", url: `https://www.google.com/search?tbm=shop&q=${q}` },
  ];
}
