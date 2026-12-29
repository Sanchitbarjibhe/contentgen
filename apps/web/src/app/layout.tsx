// app/layout.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import "@hooktos/ui/globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ConsentBanner from "@/components/ConsentBanner";
import GoogleAnalytics from "@hooktos/ui/GoogleAnalytics";
import JsonLd from "@/components/JsonLd";
import {
  organizationSchema,
  websiteSchema,
} from "@/lib/schema";
import { SITE } from "@/lib/seo/config";
import { Analytics } from "@vercel/analytics/next"
import { GoogleTagManager } from '@next/third-parties/google'


const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.webUrl),
  title: {
    default: 'HookTos AI | AI Viral Hook Generator & Creator Marketplace',
    template: '%s | HookTos AI',
  },
  description:
    'Generate viral hooks, captions, and SEO content for TikTok, Reels, and YouTube Shorts with HookTos AI.',
  icons: {
    icon: [
      { url: '/web/favicon.ico' },
      { url: '/web/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/web/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/web/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/web/favicon.ico',
    apple: [
      { url: '/web/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/web/site.webmanifest',
  keywords: [
    'HookTos AI',
    'Viral Hook Generator',
    'AI Content Generator',
    'Instagram Reels Hooks',
    'YouTube Shorts Hooks',
    'TikTok Viral Captions',
    'Social Media Content Assistant',
    'Video Retention Hooks',
  ],
  authors: [{ name: 'HookTos AI Team' }],
  creator: 'HookTos AI',
  publisher: 'HookTos AI',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE.webUrl,
    siteName: 'HookTos AI',
    title: 'HookTos AI | Viral Hooks for Social Video',
    description:
      'Create high-retention hooks and SEO-ready content for TikTok, Instagram Reels, and YouTube Shorts in seconds.',
    images: [
      {
        url: SITE.defaultOg,
        width: 1200,
        height: 630,
        alt: 'HookTos AI — Viral Hooks for Social Video',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Viral Hook Generator | HookTos AI',
    description:
      'Create viral hooks, captions, and SEO content for TikTok, Reels, and YouTube Shorts.',
    images: [SITE.defaultOg],
    creator: '@HookTosai',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim();

  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} min-h-screen bg-slate-950 font-sans text-zinc-100 antialiased`}
        suppressHydrationWarning
      >
        <JsonLd
          data={[
            organizationSchema,
            websiteSchema,
          ]}
        />
        <GoogleTagManager
          gtmId={GTM_ID}
          gtmScriptUrl="https://www.googletagmanager.com/gtm.js"
        />
        <GoogleAnalytics />
        <Navbar />
        {children}
        <Footer />
        <Analytics />
        <ConsentBanner />
      </body>
    </html>
  );
}
