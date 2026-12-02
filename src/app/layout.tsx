import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { THEME_BOOT } from "@/lib/theme";
import { SETTINGS_BOOT } from "@/lib/settings";
import { Footer } from "@/components/LegalNotice";
import { TabBar } from "@/components/TabBar";
import { CloudSync } from "@/components/Account";
import { MetricsBoot } from "@/components/MetricsBoot";
import { Analytics } from "@vercel/analytics/next";
import { ADS_CLIENT, ADS_TEST } from "@/lib/ads";
import { FONTS_URL, SITE_URL } from "@/lib/site";

const DESCRIPTION = "Adiviná el jugador y el DT del día, competí con tus amigos y compartí tu resultado. Tu conocimiento de fútbol es tu stat.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Fútbol de Primera · El que sabe, juega",
  description: DESCRIPTION,
  openGraph: { type: "website", locale: "es_AR", url: SITE_URL, siteName: "Fútbol de Primera", title: "Fútbol de Primera · El que sabe, juega", description: DESCRIPTION },
  appleWebApp: { capable: true, title: "Fútbol de 1era", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icons/icon-192-v2.png", sizes: "192x192", type: "image/png" }],
    apple: "/icons/apple-touch-icon-v2.png",
  },
  // Verificación de AdSense (método "etiqueta meta"): aparece sola cuando está NEXT_PUBLIC_ADSENSE_CLIENT.
  ...(ADS_CLIENT ? { other: { "google-adsense-account": ADS_CLIENT } } : {}),
  // Verificación de Google Search Console (método "etiqueta HTML"; es pública).
  verification: { google: "J1yy-543Y19qmfcl5QNlf1F4Q873c5ZWp1NMAU1v83U" },
  twitter: { card: "summary_large_image", title: "Fútbol de Primera · El que sabe, juega", description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#0B1D3A", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT + SETTINGS_BOOT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS_URL} />
        {/* Anuncios recompensados (solo si hay cuenta de AdSense configurada; ver src/lib/ads.ts). */}
        {ADS_CLIENT && (
          <>
            <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS_CLIENT}`} crossOrigin="anonymous" {...(ADS_TEST ? { "data-adbreak-test": "on" } : {})} />
            <script dangerouslySetInnerHTML={{ __html: "window.adsbygoogle=window.adsbygoogle||[];window.adBreak=window.adConfig=function(o){adsbygoogle.push(o)};adConfig({preloadAdBreaks:'on',sound:'on'});" }} />
          </>
        )}
      </head>
      <body>
        <Header />
        <main className="container">{children}</main>
        <Footer />
        <TabBar />
        <CloudSync />
        <MetricsBoot />
        <Analytics />
      </body>
    </html>
  );
}
