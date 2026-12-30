import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import Stripe from "stripe";
import { z } from "zod";
import {
  AD_PRICING,
  type AdCurrency,
  type AdGateway,
} from "@/lib/ad-pricing";
import {
  getRazorpayCredentials,
  getRazorpayCredentialsError,
  isRazorpayAuthenticationError,
  RAZORPAY_AUTHENTICATION_ERROR_MESSAGE,
} from "@hooktos/payments/razorpay";
import { getPremiumResourceConfig } from "@/data/premium-resources.server";
import { isSameWebOriginRequest } from "@/lib/request-origin";

export const runtime = "nodejs";

const AdRequestSchema = z.object({
  slot: z.number().int().min(1).max(8),
  duration: z.enum(["week", "month"]),
  country: z.string().regex(/^[a-zA-Z]{2}$/).optional(),
  currency: z.enum(["USD", "EUR", "INR"]).optional(),
  gateway: z.enum(["stripe", "razorpay"]).optional(),
  bannerName: z.string().trim().max(120).optional(),
}).strict();

const PremiumResourceRequestSchema = z.object({
  product: z.literal("premium-resource"),
  resourceSlug: z.string().min(1).max(120),
  category: z.enum(["prompt-packs", "templates", "swipe-files"]),
}).strict();

const RequestSchema = z.union([AdRequestSchema, PremiumResourceRequestSchema]);
const EURO_COUNTRIES = new Set([
  "AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE",
  "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK",
]);

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function detectCountry(request: NextRequest) {
  const country = (
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    ""
  ).toUpperCase();
  return /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : undefined;
}

function currencyForCountry(country: string | undefined): AdCurrency {
  if (country === "IN") return "INR";
  if (country && EURO_COUNTRIES.has(country)) return "EUR";
  return "USD";
}

function gatewayForCurrency(currency: AdCurrency): AdGateway {
  return currency === "INR" ? "razorpay" : "stripe";
}

function getPublicWebOrigin(request: NextRequest) {
  try {
    const url = new URL(
      process.env.NEXT_PUBLIC_WEB_URL ?? request.nextUrl.origin,
    );
    if (url.protocol !== "https:" && url.hostname !== "localhost") return null;
    return url.origin;
  } catch {
    return null;
  }
}

async function createPremiumResourceOrder(category: string, slug: string) {
  const config = getPremiumResourceConfig(category, slug);
  if (!config) {
    return errorResponse("This resource is not available for Premium checkout.", 404);
  }

  const credentials = getRazorpayCredentials();
  if (!credentials) {
    return errorResponse(
      getRazorpayCredentialsError() ?? "Razorpay credentials are unavailable.",
      500,
    );
  }
  if (config.resource.price.amount < 100) {
    return errorResponse("The minimum Razorpay payment is 100 paise.", 400);
  }

  try {
    const order = await new Razorpay({
      key_id: credentials.keyId,
      key_secret: credentials.keySecret,
    }).orders.create({
      amount: config.resource.price.amount,
      currency: config.resource.price.currency,
      receipt: `resource-${Date.now()}`,
      notes: { product: "premium-resource", category, slug },
    });
    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: credentials.keyId,
    });
  } catch (error) {
    console.error(`[premium resource] Razorpay order creation failed for ${slug}:`, error);
    if (isRazorpayAuthenticationError(error)) {
      return errorResponse(RAZORPAY_AUTHENTICATION_ERROR_MESSAGE, 401);
    }
    return errorResponse("Unable to start checkout. Please try again.", 500);
  }
}

export async function POST(request: NextRequest) {
  if (!isSameWebOriginRequest(request)) {
    return errorResponse("Checkout requests must come from this site.", 403);
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) return errorResponse("Invalid checkout details.", 400);
  if ("product" in parsed.data) {
    return createPremiumResourceOrder(
      parsed.data.category,
      parsed.data.resourceSlug,
    );
  }

  const country = (parsed.data.country ?? detectCountry(request))?.toUpperCase();
  const inferredCurrency = currencyForCountry(country);
  const currency =
    parsed.data.currency ??
    (parsed.data.country
      ? inferredCurrency
      : parsed.data.gateway === "razorpay"
        ? "INR"
        : parsed.data.gateway === "stripe"
          ? "USD"
          : inferredCurrency);
  if (parsed.data.country && currency !== inferredCurrency) {
    return errorResponse("The selected country and currency do not match.", 400);
  }

  const gateway = gatewayForCurrency(currency);
  if (parsed.data.gateway && parsed.data.gateway !== gateway) {
    return errorResponse("The selected payment gateway does not support this currency.", 400);
  }

  const origin = getPublicWebOrigin(request);
  if (!origin) {
    return errorResponse("Checkout return URL is not configured correctly.", 503);
  }
  const amount = AD_PRICING[parsed.data.duration][currency];
  const bannerName = parsed.data.bannerName?.trim().slice(0, 120) ?? "";
  try {
    if (gateway === "stripe") {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      if (!secretKey) {
        return errorResponse("Stripe checkout is not configured on this server.", 503);
      }
      const session = await new Stripe(secretKey).checkout.sessions.create({
        ui_mode: "embedded",
        mode: "payment",
        line_items: [{
          quantity: 1,
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: amount,
            product_data: {
              name: `HookTos billboard · ${parsed.data.duration === "week" ? "1 week" : "1 month"}`,
              description: `Ad space #${parsed.data.slot}${bannerName ? ` · ${bannerName}` : ""}`,
            },
          },
        }],
        return_url: `${origin}/web/marketplace?success=true&provider=stripe&session_id={CHECKOUT_SESSION_ID}`,
        metadata: {
          slot: String(parsed.data.slot),
          duration: parsed.data.duration,
          country: country ?? "unknown",
          bannerName,
        },
      });
      if (!session.client_secret) {
        console.error("[ad checkout] Stripe did not return an embedded session secret.");
        return errorResponse("Unable to initialize Stripe checkout.", 502);
      }
      return NextResponse.json({
        gateway,
        sessionId: session.id,
        clientSecret: session.client_secret,
      });
    }

    if (amount < 100) {
      return errorResponse("The minimum Razorpay payment is 100 paise.", 400);
    }
    const credentials = getRazorpayCredentials();
    if (!credentials) {
      return errorResponse(
        getRazorpayCredentialsError() ?? "Razorpay credentials are unavailable.",
        500,
      );
    }
    const order = await new Razorpay({
      key_id: credentials.keyId,
      key_secret: credentials.keySecret,
    }).orders.create({
      amount,
      currency: "INR",
      receipt: `ad-${parsed.data.slot}-${Date.now()}`,
      notes: {
        slot: String(parsed.data.slot),
        duration: parsed.data.duration,
        country: country ?? "unknown",
        bannerName,
      },
    });
    return NextResponse.json({
      gateway,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: credentials.keyId,
    });
  } catch (error) {
    console.error(`[ad checkout] ${gateway} checkout creation failed:`, error);
    if (gateway === "razorpay" && isRazorpayAuthenticationError(error)) {
      return errorResponse(RAZORPAY_AUTHENTICATION_ERROR_MESSAGE, 401);
    }
    return errorResponse(
      "Unable to start checkout. Please try again.",
      gateway === "razorpay" ? 500 : 502,
    );
  }
}
