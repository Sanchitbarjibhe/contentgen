import type { MetadataRoute } from "next";
import { SITE } from "@hooktos/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/web",
      disallow: ["/", "/web/api"],
    },
    sitemap: `${SITE.webUrl}/sitemap.xml`,
    host: SITE.url,
  };
}
