import "server-only";

import { cookies } from "next/headers";
import {
  resources,
  type CreatorResource,
  type PremiumResourceCategory,
} from "@/data/resources";
import { nicheResources } from "@/data/niche-resources";
import {
  PREMIUM_PROMPT_PACK_SLUG,
  PREMIUM_PROMPT_PACK_COOKIE,
} from "@/data/premium-prompt-pack-config";
import { PREMIUM_1000_HOOKS_TEMPLATE } from "@/data/premium-1000-hooks-template";
import {
  hasHooksTemplateEntitlement,
  PREMIUM_1000_HOOKS_TEMPLATE_COOKIE,
} from "@/data/premium-1000-hooks-template.server";
import {
  getResourceEntitlementCookieName,
  hasResourceEntitlement,
} from "@/data/premium-resource-entitlements.server";
import { getRazorpayCredentials } from "@hooktos/payments/razorpay";

export type PremiumResourceConfig = {
  resource: CreatorResource & {
    category: PremiumResourceCategory;
    price: { amount: number; currency: "INR" };
  };
};

const premiumResources: CreatorResource[] = [...resources, ...nicheResources];

export function getPremiumResourceConfig(
  category: string,
  slug: string,
): PremiumResourceConfig | null {
  const resource = premiumResources.find(
    (item) => item.category === category && item.slug === slug,
  );
  if (!resource || resource.premium !== true || !resource.price) {
    return null;
  }
  const { price } = resource;

  if (
    resource.category !== "prompt-packs" &&
    resource.category !== "templates" &&
    resource.category !== "swipe-files"
  ) return null;

  return {
    resource: { ...resource, premium: true, price },
  };
}

export function getPremiumResourceCard(
  resource: CreatorResource,
  unlocked: boolean,
): CreatorResource {
  if (!resource.premium) return resource;

  if (resource.category === "swipe-files") {
    return {
      ...resource,
      hook: "Unlock this Premium hook to view and copy it.",
      generatorPrompt: "",
      unlocked,
    };
  }
  if (resource.category === "prompt-packs") {
    return {
      ...resource,
      prompt: "Unlock this Premium prompt pack to view and copy its contents.",
      unlocked,
    };
  }
  if (resource.category === "templates") {
    return {
      ...resource,
      content: "Unlock this Premium template to browse and copy its contents.",
      unlocked,
    };
  }
  return resource;
}

export async function isPremiumResourceUnlockedForRequest(slug: string) {
  const cookieStore = await cookies();
  const credentials = getRazorpayCredentials();
  const token = cookieStore.get(getResourceEntitlementCookieName(slug))?.value;

  if (hasResourceEntitlement(token, slug, credentials?.keySecret)) {
    return true;
  }

  if (slug === PREMIUM_1000_HOOKS_TEMPLATE.slug) {
    return hasHooksTemplateEntitlement(
      cookieStore.get(PREMIUM_1000_HOOKS_TEMPLATE_COOKIE)?.value,
      credentials?.keySecret,
    );
  }
  return slug === PREMIUM_PROMPT_PACK_SLUG
    ? hasResourceEntitlement(
        cookieStore.get(PREMIUM_PROMPT_PACK_COOKIE)?.value,
        slug,
        credentials?.keySecret,
      )
    : false;
}

