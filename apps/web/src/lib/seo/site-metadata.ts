import type { Metadata } from "next";
import { SITE } from "@/lib/seo/config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.webUrl),
  title: {
    default: "HookTos AI | AI Viral Hook Generator & Creator Marketplace",
    template: "%s | HookTos AI",
  },
  description:
    "Generate viral hooks, captions, and SEO content for TikTok, Reels, and YouTube Shorts with HookTos AI.",
  icons: {
    icon: [
      { url: "/web/favicon.ico" },
      { url: "/web/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/web/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/web/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/web/favicon.ico",
    apple: [
      { url: "/web/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/web/site.webmanifest",
  keywords: [
    "HookTos AI",
    "Viral Hook Generator",
    "AI Content Generator",
    "Instagram Reels Hooks",
    "YouTube Shorts Hooks",
    "TikTok Viral Captions",
    "Social Media Content Assistant",
    "Video Retention Hooks",
  ],
  authors: [{ name: "HookTos AI Team" }],
  creator: "HookTos AI",
  publisher: "HookTos AI",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE.webUrl,
    siteName: "HookTos AI",
    title: "HookTos AI | Viral Hooks for Social Video",
    description:
      "Create high-retention hooks and SEO-ready content for TikTok, Instagram Reels, and YouTube Shorts in seconds.",
    images: [
      {
        url: SITE.defaultOg,
        width: 1200,
        height: 630,
        alt: "HookTos AI — Viral Hooks for Social Video",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Viral Hook Generator | HookTos AI",
    description:
      "Create viral hooks, captions, and SEO content for TikTok, Reels, and YouTube Shorts.",
    images: [SITE.defaultOg],
    creator: "@HookTosai",
  },
};
