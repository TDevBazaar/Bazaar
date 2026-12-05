import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { Toaster } from "sonner";
import { AppLaunchSplash } from "@/components/brand/AppLaunchSplash";
import { ReferralCapture } from "@/components/store/ReferralCapture";
import { siteConfig } from "@/data/site";
import { buildLocalBusinessJsonLd, buildWebSiteJsonLd } from "@/lib/seo";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  applicationName: siteConfig.name,
  appleWebApp: {
    capable: true,
    title: siteConfig.name,
    statusBarStyle: "default",
  },
  category: "technology",
  title: {
    default: `${siteConfig.name} | ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name} Cuba`,
  },
  description: siteConfig.description,
  keywords: [
    "Deve",
    "Deve Cuba",
    "DevBazaar",
    "desarrollo de software en Cuba",
    "empresa de desarrollo de software Cuba",
    "software a medida Cuba",
    "desarrollo web Cuba",
    "soporte técnico en Cuba",
    "soporte técnico informático Cuba",
    "tiendas online Cuba",
    "desarrollo ecommerce Cuba",
    "catálogo digital WhatsApp Cuba",
    "sistema de reservas online Cuba",
    "aplicaciones móviles Android Cuba",
    "reparación de computadoras Cuba",
    "reparación de laptops La Habana",
    "reparación de celulares 10 de Octubre",
    "mantenimiento de computadoras Cuba",
  ],
  authors: [{ name: siteConfig.name, url: siteConfig.siteUrl }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  formatDetection: {
    telephone: true,
    address: true,
    email: false,
  },
  alternates: {
    canonical: "/",
    languages: {
      "es-CU": "/",
      es: "/",
    },
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: siteConfig.siteUrl,
    siteName: `${siteConfig.name} — Desarrollo de Software y Soporte Técnico en Cuba`,
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteConfig.description,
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
  verification: {
    google: siteConfig.googleSiteVerification,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const localBusinessJsonLd = buildLocalBusinessJsonLd();
  const webSiteJsonLd = buildWebSiteJsonLd();

  const splashBootstrapScript =
    "(function(){try{if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(/bot|crawler|spider|lighthouse|pagespeed|whatsapp|facebookexternalhit|twitterbot|telegrambot/i.test(navigator.userAgent||''))return;var k='deve_launch_splash_seen';var isPwa=Boolean((window.matchMedia&&(window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches))||navigator.standalone);if(isPwa||!sessionStorage.getItem(k)){try{sessionStorage.setItem(k,'1');}catch(e){}document.documentElement.dataset.launchSplash=isPwa?'pwa':'web';window.setTimeout(function(){if(document.documentElement.dataset.launchSplash){delete document.documentElement.dataset.launchSplash;}},2600);}}catch(e){}})();";

  return (
    <html
      lang={siteConfig.language}
      className={`${plusJakarta.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <body className="relative min-h-screen bg-white text-zinc-950 antialiased selection:bg-violet-600/20 selection:text-violet-950">
        <script dangerouslySetInnerHTML={{ __html: splashBootstrapScript }} />
        <AppLaunchSplash />
        {/* Global architectural grid + soft ambient violet glow across the entire site */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-white bg-grid-light"
        >
          <div className="absolute inset-x-0 top-0 h-[560px] radial-glow-light" />
          <div className="absolute -right-40 top-1/3 h-[420px] w-[420px] rounded-full bg-violet-200/25 blur-3xl" />
          <div className="absolute -left-40 bottom-1/4 h-[420px] w-[420px] rounded-full bg-indigo-200/20 blur-3xl" />
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(localBusinessJsonLd),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(webSiteJsonLd),
          }}
        />
        <Suspense fallback={null}>
          <ReferralCapture />
        </Suspense>
        {children}
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
