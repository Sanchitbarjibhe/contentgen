import type { ReactNode } from "react";
import WebSiteShell from "@web/components/WebSiteShell";
import { metadata as webMetadata } from "@web/lib/seo/site-metadata";

export const metadata = webMetadata;

export default function WebLayout({ children }: { children: ReactNode }) {
  return <WebSiteShell>{children}</WebSiteShell>;
}
