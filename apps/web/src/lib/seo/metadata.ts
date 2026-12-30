import type { Metadata } from "next";
import { SITE, WEB_BASE_PATH } from "@hooktos/config/site";

type BuildMetadataInput = {
  title: string;
  description: string;
  path: string;
  image?: string;
  noindex?: boolean;
  type?: "website" | "article";
};

export function buildMetadata({
  title,
  description,
  path,
  image,
  noindex,
  type = "website",
}: BuildMetadataInput): Metadata {
  const normalizedPath =
    path === "/" ? "/" : `/${path.replace(/^\/+|\/+$/g, "")}`;
  const url =
    normalizedPath === "/" ? SITE.webUrl : `${SITE.webUrl}${normalizedPath}`;
  const imageUrl = image ?? SITE.defaultOg;
  const og = /^https?:\/\//i.test(imageUrl)
    ? imageUrl
    : imageUrl.startsWith(`${WEB_BASE_PATH}/`)
      ? `${SITE.url}${imageUrl}`
      : `${SITE.webUrl}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
  const brandSuffix = ` | ${SITE.name}`;
  const hasBrand = /hooktos(?: ai)?/i.test(title);
  const brandedTitle = hasBrand ? title : `${title}${brandSuffix}`;
  const fullTitle =
    brandedTitle.length > 60
      ? hasBrand
        ? `${brandedTitle.slice(0, 59).trimEnd()}…`
        : `${title.slice(0, 60 - brandSuffix.length - 1).trimEnd()}…${brandSuffix}`
      : brandedTitle;
  const desc =
    description.length > 155
      ? `${description.slice(0, 154).trimEnd()}…`
      : description;

  return {
    metadataBase: new URL(SITE.webUrl),
    title: { absolute: fullTitle },
    description: desc,
    alternates: { canonical: url },
    robots: noindex
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description: desc,
      url,
      siteName: SITE.name,
      type,
      images: [{ url: og, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: desc,
      images: [og],
      site: SITE.twitter,
    },
  };
}
