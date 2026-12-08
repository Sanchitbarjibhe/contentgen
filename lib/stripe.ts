import "server-only";
import Stripe from "stripe";
import { readServerEnv } from "@/lib/server-env";

const stripeSecretKey = readServerEnv("STRIPE_SECRET_KEY");
if (!stripeSecretKey) {
  throw new Error("STRIPE_SECRET_KEY is required for Stripe checkout and webhooks.");
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2024-06-20",
  typescript: true,
});

export const PRICE_IDS = {
  PRO: readServerEnv("NEXT_PUBLIC_STRIPE_PRO_PRICE_ID") ?? "",
  AGENCY: readServerEnv("NEXT_PUBLIC_STRIPE_AGENCY_PRICE_ID") ?? "",
} as const;

export function planFromPriceId(priceId: string | null | undefined): "FREE" | "PRO" | "AGENCY" {
  if (priceId === PRICE_IDS.PRO) return "PRO";
  if (priceId === PRICE_IDS.AGENCY) return "AGENCY";
  return "FREE";
}
