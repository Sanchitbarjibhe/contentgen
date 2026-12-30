import type { ReactNode } from "react";
import { GoogleTagManager } from "@next/third-parties/google";
import ConsentBanner from "@/components/ConsentBanner";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import Navbar from "@/components/Navbar";
import { organizationSchema, websiteSchema } from "@/lib/schema";

export default function WebSiteShell({ children }: { children: ReactNode }) {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim();

  return (
    <>
      <JsonLd data={[organizationSchema, websiteSchema]} />
      <GoogleTagManager
        gtmId={gtmId}
        gtmScriptUrl="https://www.googletagmanager.com/gtm.js"
      />
      <Navbar />
      {children}
      <Footer />
      <ConsentBanner />
    </>
  );
}
