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

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://hooktos.com")
  .replace(/\/+$/, "");
const publicWebUrl = (process.env.NEXT_PUBLIC_WEB_URL || "https://hooktos.com")
  .replace(/\/+$/, "");
const webDeploymentUrl =
  process.env.WEB_DEPLOYMENT_URL?.replace(/\/+$/, "") ||
  (process.env.NODE_ENV === "development" ? "http://localhost:3001" : undefined);

function getOrigin(value) {
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

function getVercelOrigin(value) {
  if (!value) return undefined;
  return getOrigin(value.includes("://") ? value : `https://${value}`);
}

if (process.env.VERCEL === "1" && !webDeploymentUrl) {
  throw new Error("Set WEB_DEPLOYMENT_URL to the apps/web deployment origin.");
}

if (webDeploymentUrl) {
  let deploymentOrigin;
  try {
    deploymentOrigin = new URL(webDeploymentUrl);
  } catch {
    throw new Error("WEB_DEPLOYMENT_URL must be an absolute URL.");
  }
  if (
    deploymentOrigin.protocol !== "https:" &&
    deploymentOrigin.hostname !== "localhost"
  ) {
    throw new Error("WEB_DEPLOYMENT_URL must use HTTPS.");
  }
  if (
    deploymentOrigin.pathname !== "/" ||
    deploymentOrigin.search ||
    deploymentOrigin.hash ||
    deploymentOrigin.username ||
    deploymentOrigin.password
  ) {
    throw new Error("WEB_DEPLOYMENT_URL must contain only the deployment origin.");
  }
  const appOrigins = [
    getOrigin(appUrl),
    getOrigin(publicWebUrl),
    getVercelOrigin(process.env.VERCEL_URL),
    getVercelOrigin(process.env.VERCEL_BRANCH_URL),
    getVercelOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL),
  ].filter(Boolean);
  if (
    appOrigins.includes(deploymentOrigin.origin)
  ) {
    throw new Error(
      "WEB_DEPLOYMENT_URL must target the separate apps/web deployment, not an app or public HookTos origin.",
    );
  }
}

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
        destination: `${publicWebUrl}/web`,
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
  async rewrites() {
    if (!webDeploymentUrl) return [];
    return [
      {
        source: "/web",
        destination: `${webDeploymentUrl}/web`,
      },
      {
        source: "/web/:path*",
        destination: `${webDeploymentUrl}/web/:path*`,
      },
    ];
  },
};

export default nextConfig;
