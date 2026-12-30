import { SITE } from "./config";

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE.webUrl}/#organization`,
    name: SITE.name,
    alternateName: ["HookTos", "HookTos AI"],
    url: SITE.webUrl,
    logo: {
      "@type": "ImageObject",
      url: `${SITE.webUrl}/android-chrome-512x512.png`,
      width: 512,
      height: 512,
    },
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE.webUrl}/#website`,
    url: SITE.webUrl,
    name: SITE.name,
    publisher: { "@id": `${SITE.webUrl}/#organization` },
    inLanguage: "en",
  };
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: /^https?:\/\//i.test(item.url)
        ? item.url
        : `${SITE.webUrl}${item.url}`,
    })),
  };
}

export function articleSchema(article: {
  headline: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  description?: string;
  image?: string;
}) {
  const url = `${SITE.webUrl}${article.url}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: article.headline,
    description: article.description,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: article.datePublished,
    dateModified: article.dateModified ?? article.datePublished,
    image: article.image ? `${SITE.webUrl}${article.image}` : `${SITE.webUrl}/opengraph-image`,
    author: { "@type": "Organization", name: SITE.name },
    publisher: { "@id": `${SITE.webUrl}/#organization` },
  };
}

export function softwareAppSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${SITE.webUrl}/hooks#software`,
    name: "HookTos AI Viral Hook Generator",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: `${SITE.webUrl}/hooks`,
    offers: [
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "USD",
        url: `${SITE.webUrl}/hooks`,
      },
      {
        "@type": "Offer",
        name: "Pro · one month",
        price: "9.99",
        priceCurrency: "USD",
        description: "One-time purchase for one month of Pro access; does not automatically renew.",
        url: `${SITE.webUrl}/hooks`,
      },
    ],
  };
}

export function itemListSchema(
  name: string,
  items: { name: string; url: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: /^https?:\/\//i.test(item.url)
        ? item.url
        : `${SITE.webUrl}${item.url}`,
    })),
  };
}

export function collectionPageSchema(page: {
  name: string;
  description: string;
  url: string;
  items: { name: string; url: string }[];
}) {
  const url = /^https?:\/\//i.test(page.url)
    ? page.url
    : `${SITE.webUrl}${page.url}`;

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    name: page.name,
    description: page.description,
    url,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: page.items.length,
      itemListElement: page.items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: /^https?:\/\//i.test(item.url)
          ? item.url
          : `${SITE.webUrl}${item.url}`,
      })),
    },
  };
}

export function resourceArticleSchema(article: {
  headline: string;
  description: string;
  url: string;
}) {
  const url = /^https?:\/\//i.test(article.url)
    ? article.url
    : `${SITE.webUrl}${article.url}`;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: article.headline,
    description: article.description,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    author: { "@type": "Organization", name: SITE.name },
    publisher: { "@id": `${SITE.webUrl}/#organization` },
    inLanguage: "en",
  };
}
