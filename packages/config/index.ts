export const publicRoutes = [
  "/web",
  "/web/hooks",
  "/web/blog",
  "/web/resources",
  "/web/marketplace",
  "/web/pricing",
  "/web/tools",
  "/web/audio",
  "/web/hashtag",
  "/web/about",
  "/web/changelog",
  "/web/privacy-policy",
  "/web/cookie-policy",
  "/web/terms-of-service",
  "/web/refund-policy",
] as const;

export const APP_ENTRY_PATH = "/";

export const privateRoutes = [
  "/dashboard",
  "/admin",
  "/account",
  "/sign-in",
  "/sign-up",
  "/api",
] as const;

export const legacyDashboardRedirect = "/dashboard";

export { SUPPORT_EMAIL } from "./social";
