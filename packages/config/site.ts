const siteOrigin =
  process.env.NEXT_PUBLIC_WEB_URL?.replace(/\/+$/, "") || "https://hooktos.com";

export const WEB_BASE_PATH = "/web";

export const SITE = {
  name: "HookTos AI",
  url: siteOrigin,
  webUrl: `${siteOrigin}${WEB_BASE_PATH}`,
  year: 2026,
  twitter: "@HookTosai",
  defaultOg: `${WEB_BASE_PATH}/opengraph-image`,
} as const;

export function webUrl(path = "/") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE.webUrl}${normalizedPath}`;
}

export function webPath(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (normalizedPath === "/") return WEB_BASE_PATH;
  if (
    normalizedPath === WEB_BASE_PATH ||
    normalizedPath.startsWith(`${WEB_BASE_PATH}/`)
  ) {
    return normalizedPath;
  }
  return `${WEB_BASE_PATH}${normalizedPath}`;
}
