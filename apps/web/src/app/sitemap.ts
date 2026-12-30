import type { MetadataRoute } from "next";
import fs from "node:fs";
import path from "node:path";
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

type FrontMatter = {
  slug?: string;
  date?: string;
  updated?: string;
  draft?: string;
  cover?: string;
};

const BLOG_DIR =
  [
    path.join(process.cwd(), "src", "content", "blogs"),
    path.resolve(process.cwd(), "..", "web", "src", "content", "blogs"),
    path.resolve(process.cwd(), "apps", "web", "src", "content", "blogs"),
  ].find(fs.existsSync) ?? path.join(process.cwd(), "src", "content", "blogs");

function readFrontMatter(content: string): FrontMatter {
  const match = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!kv) continue;
    data[kv[1]] = kv[2]
      .replace(/\s+#.*$/, "")
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return data;
}

function toDate(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date;
}

function absoluteUrl(url: string): string {
  return /^https?:\/\//i.test(url)
    ? url
    : `${SITE.webUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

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

  let blogEntries: MetadataRoute.Sitemap = [];
  if (fs.existsSync(BLOG_DIR)) {
    blogEntries = fs
      .readdirSync(BLOG_DIR)
      .filter((file) => /\.(md|mdx)$/i.test(file) && !file.startsWith("_"))
      .flatMap((file): MetadataRoute.Sitemap => {
        const fullPath = path.join(BLOG_DIR, file);
        const raw = fs.readFileSync(fullPath, "utf8");
        const frontMatter = readFrontMatter(raw);
        if (frontMatter.draft === "true") return [];

        const fileSlug = file
          .replace(/(?:\.(?:md|mdx))+$/i, "")
          .replace(/_/g, "-")
          .replace(/-+/g, "-")
          .toLowerCase();
        const slug = (frontMatter.slug ?? fileSlug)
          .replace(/_/g, "-")
          .replace(/-+/g, "-")
          .toLowerCase();
        const fileTime = fs.statSync(fullPath).mtime;
        const published = toDate(frontMatter.date, fileTime);
        const lastModified = toDate(frontMatter.updated, published);

        return [{
          url: `${SITE.webUrl}/blog/${slug}`,
          changeFrequency: "monthly",
          priority: 0.7,
          lastModified,
          ...(frontMatter.cover
            ? { images: [absoluteUrl(frontMatter.cover)] }
            : {}),
        }];
      });
  }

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
