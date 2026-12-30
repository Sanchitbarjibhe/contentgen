import type { MetadataRoute } from "next";
import { BlogPosts } from "@/lib/BlogPosts";
import { PLATFORMS } from "@/lib/hook-pages";
import { getAllHookPages } from "@/lib/pseo/data";
import { marketplaceCategories } from "@/optimizations/SEO/marketplace-categories";
import { SITE } from "@/lib/seo/config";
import {
  RESOURCE_CATEGORIES,
  resources as starterResources,
} from "@/data/resources";
import { nicheResources } from "@/data/niche-resources";
import { prisma } from "@hooktos/db";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const buildTime = new Date();
  const resourceCategories = new Set<string>(RESOURCE_CATEGORIES);
  const staticEntries: MetadataRoute.Sitemap = [
    { url: SITE.webUrl, changeFrequency: "daily", priority: 1, lastModified: buildTime },
    { url: `${SITE.webUrl}/hooks`, changeFrequency: "weekly", priority: 0.9, lastModified: buildTime },
    { url: `${SITE.webUrl}/pricing`, changeFrequency: "monthly", priority: 0.8, lastModified: buildTime },
    { url: `${SITE.webUrl}/marketplace`, changeFrequency: "daily", priority: 0.9, lastModified: buildTime },
    { url: `${SITE.webUrl}/blog`, changeFrequency: "daily", priority: 0.8, lastModified: buildTime },
    { url: `${SITE.webUrl}/tools`, changeFrequency: "weekly", priority: 0.8, lastModified: buildTime },
    { url: `${SITE.webUrl}/audio`, changeFrequency: "daily", priority: 0.8, lastModified: buildTime },
    { url: `${SITE.webUrl}/hashtag`, changeFrequency: "weekly", priority: 0.8, lastModified: buildTime },
    { url: `${SITE.webUrl}/about`, changeFrequency: "monthly", priority: 0.6, lastModified: new Date("2026-10-19") },
    { url: `${SITE.webUrl}/changelog`, changeFrequency: "weekly", priority: 0.5, lastModified: new Date("2026-10-19") },
    { url: `${SITE.webUrl}/terms-of-service`, changeFrequency: "yearly", priority: 0.3, lastModified: new Date("2026-12-10") },
    { url: `${SITE.webUrl}/refund-policy`, changeFrequency: "yearly", priority: 0.3, lastModified: new Date("2026-12-10") },
    { url: `${SITE.webUrl}/privacy-policy`, changeFrequency: "yearly", priority: 0.3, lastModified: new Date("2026-12-10") },
    { url: `${SITE.webUrl}/cookie-policy`, changeFrequency: "yearly", priority: 0.3, lastModified: new Date("2026-12-10") },
  ];

  const categoryEntries: MetadataRoute.Sitemap = Object.values(
    marketplaceCategories,
  ).map((category) => ({
    url: `${SITE.webUrl}/marketplace/${category.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
    lastModified: buildTime,
  }));

  const resourceCategoryEntries: MetadataRoute.Sitemap = RESOURCE_CATEGORIES.map(
    (category) => ({
      url: `${SITE.webUrl}/resources/${category}`,
      changeFrequency: "weekly",
      priority: 0.7,
      lastModified: buildTime,
    }),
  );

  const resourceEntryMap = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const resource of [...starterResources, ...nicheResources]) {
    const url = `${SITE.webUrl}/resources/${resource.category}/${resource.slug}`;
    resourceEntryMap.set(url, {
      url,
      changeFrequency: "monthly",
      priority: 0.6,
      lastModified: buildTime,
    });
  }
  try {
    const databaseResources = await prisma.creatorResource.findMany({
      select: { category: true, slug: true, updatedAt: true },
    });
    for (const resource of databaseResources) {
      if (!resourceCategories.has(resource.category)) continue;
      const url = `${SITE.webUrl}/resources/${resource.category}/${resource.slug}`;
      resourceEntryMap.set(url, {
        url,
        changeFrequency: "monthly",
        priority: 0.6,
        lastModified: resource.updatedAt,
      });
    }
  } catch (error) {
    console.error("[sitemap] unable to load database resources; using static catalog:", error);
  }

  const platformEntries: MetadataRoute.Sitemap = PLATFORMS.map((platform) => ({
    url: `${SITE.webUrl}/hooks/${platform.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
    lastModified: buildTime,
  }));

  const hookEntries: MetadataRoute.Sitemap = getAllHookPages({ onlyIndexable: true }).map(
    (page) => ({
      url: `${SITE.webUrl}/hooks/${page.platformSlug}/${page.hookTypeSlug}`,
      changeFrequency: "monthly",
      priority: 0.6,
      lastModified: buildTime,
    }),
  );

  const blogEntries: MetadataRoute.Sitemap = BlogPosts.map((post) => ({
    url: `${SITE.webUrl}/blog/${post.slug}`,
    changeFrequency: "monthly",
    priority: 0.7,
    lastModified: new Date(post.date),
  }));

  return [
    ...staticEntries,
    ...categoryEntries,
    ...resourceCategoryEntries,
    {
      url: `${SITE.webUrl}/resources`,
      changeFrequency: "weekly",
      priority: 0.8,
      lastModified: buildTime,
    },
    ...resourceEntryMap.values(),
    ...platformEntries,
    ...hookEntries,
    ...blogEntries,
  ];
}
