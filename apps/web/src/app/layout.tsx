// app/layout.tsx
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
import { metadata } from "@/lib/seo/site-metadata";
import { Analytics } from "@vercel/analytics/next";
import { GoogleTagManager } from "@next/third-parties/google";

export { metadata };

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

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
