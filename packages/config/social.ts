export const SUPPORT_EMAIL = "support@hooktos.com";

export const SOCIAL_URLS = {
  youtube: "https://www.youtube.com/@hooktosAI",
  instagram: "https://www.instagram.com/hooktosai",
  linkedin: "https://www.linkedin.com/hooktosai",
  pinterest: "https://in.pinterest.com/hooktos/",
  productHunt: "https://www.producthunt.com/@hooktos_ai",
  x: "https://x.com/HookTos",
} as const;

export const SOCIAL_PROFILES = [
  { platform: "youtube", label: "YouTube", href: SOCIAL_URLS.youtube },
  { platform: "instagram", label: "Instagram", href: SOCIAL_URLS.instagram },
  { platform: "linkedin", label: "LinkedIn", href: SOCIAL_URLS.linkedin },
  { platform: "pinterest", label: "Pinterest", href: SOCIAL_URLS.pinterest },
  { platform: "productHunt", label: "Product Hunt", href: SOCIAL_URLS.productHunt },
  { platform: "x", label: "X", href: SOCIAL_URLS.x },
] as const;

export type SocialPlatform = (typeof SOCIAL_PROFILES)[number]["platform"];

export function isValidSocialUrl(href: string) {
  try {
    const url = new URL(href);
    return (
      url.protocol === "https:" &&
      url.hostname.includes(".") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function getConfiguredSocialProfiles() {
  return SOCIAL_PROFILES.filter(({ href }) => isValidSocialUrl(href));
}
