import type { Metadata, Viewport } from "next";
// Self-hosted fonts (bundled, no build-time network): Plus Jakarta Sans (body)
// + Bricolage Grotesque (headings). Family names and CSS vars set in globals.css.
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import { BRAND, SITE_URL } from "@/lib/constants";
import { Toaster } from "@/components/ui/toaster";
import { I18nProvider } from "@/components/i18n-provider";
import { MetaPixel } from "@/components/meta-pixel";
import { StatusBarManager } from "@/components/native/status-bar-manager";
import { getServerLocale } from "@/lib/i18n-server";

const TITLE = `${BRAND.name} — ${BRAND.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: BRAND.promise,
  manifest: "/manifest.webmanifest",
  applicationName: BRAND.name,
  keywords: [
    "used car inspection",
    "AI car inspection",
    "hidden damage detection",
    "accident car check",
    "repainted car detection",
    "VIN check",
    "vehicle history report",
    "inspection voiture occasion",
    "détecter voiture accidentée",
    "vérifier un VIN",
    "voiture accidentée",
  ],
  authors: [{ name: BRAND.name }],
  appleWebApp: {
    capable: true,
    // Edge-to-edge: the web view fills the whole screen (under the status bar
    // and home indicator). Screens provide their own background + safe-area
    // padding so the app reads full-bleed, like a native store app.
    statusBarStyle: "black-translucent",
    title: BRAND.name,
  },
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    title: TITLE,
    description: BRAND.promise,
    url: SITE_URL,
    locale: "en_US",
    alternateLocale: "fr_FR",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: BRAND.promise,
  },
};

export const viewport: Viewport = {
  // Dark status-bar tint (Android PWA) that matches the app's dark top areas.
  themeColor: "#0e1322",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover", // respect device safe areas (notch / home indicator)
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getServerLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        {/* Standalone-only status-bar scrim: keeps the white status icons legible
            over light screen tops when the web view is edge-to-edge. Invisible
            over dark heroes and in a normal browser tab. */}
        <div aria-hidden className="app-status-scrim" />
        <StatusBarManager />
        <MetaPixel />
        <I18nProvider locale={locale}>
          {children}
          <Toaster />
        </I18nProvider>
      </body>
    </html>
  );
}
