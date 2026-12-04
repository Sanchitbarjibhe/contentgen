import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export const PREMIUM_RESOURCE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function getResourceEntitlementCookieName(resourceSlug: string) {
  return `hooktos_premium_resource_${resourceSlug}`;
}

function createEntitlementSignature(
  resourceSlug: string,
  expiresAt: number,
  secret: string,
) {
  return createHmac("sha256", secret)
    .update(`${resourceSlug}:${expiresAt}`)
    .digest("hex");
}

export function createResourceEntitlementToken(
  resourceSlug: string,
  expiresAt: number,
  secret: string,
) {
  const signature = createEntitlementSignature(resourceSlug, expiresAt, secret);
  return `${expiresAt}.${signature}`;
}

export function hasResourceEntitlement(
  token: string | undefined,
  resourceSlug: string,
  secret: string | undefined,
  now = Date.now(),
) {
  if (!token || !secret) return false;
  const [expiresAtText, signature, extra] = token.split(".");
  if (
    extra !== undefined ||
    typeof expiresAtText !== "string" ||
    typeof signature !== "string" ||
    !/^\d+$/.test(expiresAtText) ||
    !/^[a-f0-9]{64}$/.test(signature)
  ) {
    return false;
  }

  const expiresAt = Number(expiresAtText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;

  const expected = createEntitlementSignature(resourceSlug, expiresAt, secret);
  return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"));
}
