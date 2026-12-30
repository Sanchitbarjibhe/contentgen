import nextEnv from "@next/env";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { loadEnvConfig } = nextEnv;
const monorepoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const nextLoadedEnv = { ...process.env };
loadEnvConfig(
  monorepoRoot,
  process.env.NODE_ENV === "development",
  console,
  true,
);
Object.assign(process.env, nextLoadedEnv);

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    inlineCss: true,
  },
  trailingSlash: false,
  transpilePackages: [
    "@hooktos/config",
    "@hooktos/db",
    "@hooktos/payments",
    "@hooktos/types",
    "@hooktos/ui",
    "@hooktos/utils",
  ],
  async redirects() {
    return [
      {
        source: "/dashboard",
        destination: "/",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "query", key: "view", value: "landing" }],
        destination: "/web",
        permanent: false,
      },
      {
        source: "/blogs",
        destination: "/web/blog",
        permanent: true,
      },
      {
        source: "/blog/ai-content-strategies-for-saas",
        destination: "/web/blog/ai-content-generation-blog-seo-optimization-guide",
        permanent: true,
      },
      {
        source: "/blog/how-to-hook-viewers-in-3-seconds",
        destination: "/web/blog/short-form-content-strategy",
        permanent: true,
      },
      {
        source: "/blog/how-to-use-ai-prompt-for-seo",
        destination: "/web/blog/how-to-use-ai-prompts-for-seo",
        permanent: true,
      },
      {
        source: "/blog/monetize-small-audience",
        destination: "/web/blog/monetize-a-small-audience",
        permanent: true,
      },
      ...[
        "hook",
        "hooks",
        "blog",
        "resources",
        "marketplace",
        "pricing",
        "privacy-policy",
        "cookie-policy",
        "refund-policy",
        "about",
        "audio",
        "hashtag",
        "tools",
        "waitlist",
        "claim-spot",
        "changelog",
        "terms-of-service",
      ].map((route) => ({
        source: `/${route}/:path*`,
        destination: `/web/${route}/:path*`,
        permanent: true,
      })),
      {
        source: "/terms",
        destination: "/web/terms-of-service",
        permanent: true,
      },
      {
        source: "/directory/:path*",
        destination: "/web/marketplace/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
