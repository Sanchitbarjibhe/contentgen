// app/layout.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "@/app/globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ConsentBanner from "@/components/ConsentBanner";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import JsonLd from "@/components/JsonLd";
import {
  organizationSchema,
  websiteSchema,
} from "@/lib/schema";
import { SITE } from "@/lib/seo/config";
import { hasClerkConfiguration } from "@/lib/clerk-config";
import { Analytics } from "@vercel/analytics/next"
import { GoogleTagManager } from '@next/third-parties/google'


const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: 'HookTos AI | AI Viral Hook Generator & Creator Marketplace',
    template: '%s | HookTos AI',
  },
  description:
    'Generate viral hooks, captions, and SEO content for TikTok, Reels, and YouTube Shorts with HookTos AI.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/site.webmanifest',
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
    url: SITE.url,
    siteName: 'HookTos AI',
    title: 'HookTos AI | Viral Hooks for Social Video',
    description:
      'Create high-retention hooks and SEO-ready content for TikTok, Instagram Reels, and YouTube Shorts in seconds.',
    images: [
      {
        url: '/opengraph-image',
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
    images: ['/opengraph-image'],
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
        {hasClerkConfiguration() ? (
          <ClerkProvider appearance={{ variables: { colorPrimary: "#4F46E5" } }}>
            <Navbar />
            {children}
            <Footer />
            <Analytics />
          </ClerkProvider>
        ) : (
          <>
            <Navbar />
            {children}
            <Footer />
            <Analytics />
          </>
        )}
        <ConsentBanner />
      </body>
    </html>
  );
}
