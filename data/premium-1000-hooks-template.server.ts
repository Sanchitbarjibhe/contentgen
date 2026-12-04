import "server-only";

import {
  hasResourceEntitlement,
  createResourceEntitlementToken,
} from "@/data/premium-resource-entitlements.server";
import {
  PREMIUM_1000_HOOKS_TEMPLATE,
  PREMIUM_1000_HOOKS_TEMPLATE_COOKIE,
} from "@/data/premium-1000-hooks-template";

export { PREMIUM_1000_HOOKS_TEMPLATE_COOKIE };

export function createHooksTemplateEntitlementToken(
  expiresAt: number,
  secret: string,
) {
  return createResourceEntitlementToken(
    PREMIUM_1000_HOOKS_TEMPLATE.slug,
    expiresAt,
    secret,
  );
}

export function hasHooksTemplateEntitlement(
  token: string | undefined,
  secret: string | undefined,
  now?: number,
) {
  return hasResourceEntitlement(
    token,
    PREMIUM_1000_HOOKS_TEMPLATE.slug,
    secret,
    now,
  );
}
