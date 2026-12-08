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
  ANON_COOKIE_MAX_AGE,
  ANON_ID_COOKIE,
  getOrCreateUsage,
  newAnonId,
} from "@/lib/anonymous";
import {
  getRazorpayCredentialsError,
  getRazorpayCredentials,
  isRazorpayAuthenticationError,
  RAZORPAY_AUTHENTICATION_ERROR_MESSAGE,
} from "@/lib/razorpay-config";
import { getPremiumResourceConfig } from "@/data/premium-resources.server";
import {
  PRO_MONTHLY_AMOUNT_PAISE,
  PRO_MONTHLY_AMOUNT_USD_CENTS,
} from "@/lib/plan-pricing";
import { isLiveOneRupeeTestEnabled } from "@/lib/live-payment-test.server";
import { readServerEnv } from "@/lib/server-env";

const ONE_RUPEE_TEST_AMOUNT_PAISE = 100;

export const runtime = "nodejs";

const AdRequestSchema = z
  .object({
    slot: z.number().int().min(1).max(8),
    duration: z.enum(["week", "month"]),
    country: z.string().regex(/^[a-zA-Z]{2}$/).optional(),
    currency: z.enum(["USD", "EUR", "INR"]).optional(),
    gateway: z.enum(["stripe", "razorpay"]).optional(),
    bannerName: z.string().trim().max(120).optional(),
  })
  .strict();

const PremiumResourceRequestSchema = z
  .object({
    product: z.literal("premium-resource"),
    resourceSlug: z.string().min(1).max(120),
    category: z.enum(["prompt-packs", "templates", "swipe-files"]),
  })
  .strict();

const ProPlanRequestSchema = z
  .object({
    product: z.literal("pro-plan"),
    country: z.enum(["IN", "US"]).optional(),
    testOneRupee: z.literal(true).optional(),
  })
  .strict();

const RequestSchema = z.union([
  AdRequestSchema,
  PremiumResourceRequestSchema,
  ProPlanRequestSchema,
]);

const EURO_COUNTRIES = new Set([
  "AT",
  "BE",
  "CY",
  "DE",
  "EE",
  "ES",
  "FI",
  "FR",
  "GR",
  "HR",
  "IE",
  "IT",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "PT",
  "SI",
  "SK",
]);

function detectCountry(request: NextRequest) {
  const vercelCountry = request.headers.get("x-vercel-ip-country");
  const cloudflareCountry = request.headers.get("cf-ipcountry");
  const country = (vercelCountry ?? cloudflareCountry ?? "").toUpperCase();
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

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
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
      notes: {
        product: "premium-resource",
        category,
        slug,
      },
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
      return errorResponse(
        RAZORPAY_AUTHENTICATION_ERROR_MESSAGE,
        401,
      );
    }
    return errorResponse("Unable to start checkout. Please try again.", 500);
  }
}

async function createProPlanCheckout(
  request: NextRequest,
  country: "IN" | "US",
  testOneRupee: boolean,
) {
  if (testOneRupee && !isLiveOneRupeeTestEnabled()) {
    return errorResponse("The ₹1 payment test is not enabled.", 403);
  }
  if (testOneRupee && country !== "IN") {
    return errorResponse("The ₹1 payment test is only available with INR checkout.", 400);
  }

  const existingUserId = request.cookies.get(ANON_ID_COOKIE)?.value;
  const userId = existingUserId ?? newAnonId();
  const usage = await getOrCreateUsage(userId);
  if (usage.isPremium) {
    return errorResponse("Pro is already active for this browser.", 409);
  }

  if (country === "US") {
    const secretKey = readServerEnv("STRIPE_SECRET_KEY");
    if (!secretKey) {
      return errorResponse("Stripe checkout is not configured on this server.", 503);
    }

    let origin: string;
    try {
      const configuredOrigin = new URL(
        readServerEnv("NEXT_PUBLIC_APP_URL") ?? request.nextUrl.origin,
      );
      if (
        configuredOrigin.protocol !== "https:" &&
        configuredOrigin.hostname !== "localhost"
      ) {
        return errorResponse("The checkout return URL must use HTTPS.", 503);
      }
      origin = configuredOrigin.origin;
    } catch {
      return errorResponse("Checkout return URL is not configured correctly.", 503);
    }

    try {
      const stripe = new Stripe(secretKey);
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        client_reference_id: userId,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: PRO_MONTHLY_AMOUNT_USD_CENTS,
              product_data: {
                name: "HookTos AI Pro · 1 month",
                description: "One month of Pro access. Does not automatically renew.",
              },
            },
          },
        ],
        success_url: `${origin}/api/verify-checkout?provider=stripe&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/dashboard?pro_payment=cancelled`,
        metadata: { product: "pro-plan", anonId: userId },
      });

      if (!session.url) {
        console.error("[pro checkout] Stripe did not return a hosted checkout URL.");
        return errorResponse("Unable to initialize Stripe checkout.", 502);
      }

      const response = NextResponse.json({ gateway: "stripe", url: session.url });
      if (!existingUserId) {
        response.cookies.set({
          name: ANON_ID_COOKIE,
          value: userId,
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: ANON_COOKIE_MAX_AGE,
          path: "/",
        });
      }
      return response;
    } catch (error) {
      console.error("[pro checkout] Stripe checkout creation failed:", error);
      return errorResponse("Unable to start Stripe checkout. Please try again.", 502);
    }
  }

  const credentials = getRazorpayCredentials();
  if (!credentials) {
    return errorResponse(
      getRazorpayCredentialsError() ?? "Razorpay credentials are unavailable.",
      500,
    );
  }

  const amount = testOneRupee
    ? ONE_RUPEE_TEST_AMOUNT_PAISE
    : PRO_MONTHLY_AMOUNT_PAISE;
  if (amount < 100) {
    return errorResponse("The minimum Razorpay payment is 100 paise.", 400);
  }

  try {
    const order = await new Razorpay({
      key_id: credentials.keyId,
      key_secret: credentials.keySecret,
    }).orders.create({
      amount,
      currency: "INR",
      receipt: `pro-${Date.now()}`,
      notes: {
        product: "pro-plan",
        anonId: userId,
        ...(testOneRupee ? { paymentTest: "one-rupee" } : {}),
      },
    });
    const response = NextResponse.json({
      gateway: "razorpay",
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: credentials.keyId,
    });
    if (!existingUserId) {
      response.cookies.set({
        name: ANON_ID_COOKIE,
        value: userId,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: ANON_COOKIE_MAX_AGE,
        path: "/",
      });
    }
    return response;
  } catch (error) {
    console.error("[pro checkout] Razorpay order creation failed:", error);
    if (isRazorpayAuthenticationError(error)) {
      return errorResponse(
        RAZORPAY_AUTHENTICATION_ERROR_MESSAGE,
        401,
      );
    }
    return errorResponse("Unable to start Pro checkout. Please try again.", 500);
  }
}

export async function POST(request: NextRequest) {
  const originHeader = request.headers.get("origin");
  if (originHeader) {
    try {
      if (new URL(originHeader).origin !== request.nextUrl.origin) {
        return errorResponse("Checkout requests must come from this site.", 403);
      }
    } catch {
      return errorResponse("The request origin is invalid.", 403);
    }
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("Invalid checkout details.", 400);
  }

  if ("product" in parsed.data) {
    if (parsed.data.product === "pro-plan") {
      const country = parsed.data.country ?? detectCountry(request);
      return createProPlanCheckout(
        request,
        country === "IN" ? "IN" : "US",
        parsed.data.testOneRupee === true,
      );
    }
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

  const amount = AD_PRICING[parsed.data.duration][currency];
  const bannerName = parsed.data.bannerName?.trim().slice(0, 120) ?? "";
  let origin: string;
  try {
    const configuredOrigin = new URL(
      readServerEnv("NEXT_PUBLIC_APP_URL") ?? request.nextUrl.origin,
    );
    if (
      configuredOrigin.protocol !== "https:" &&
      configuredOrigin.hostname !== "localhost"
    ) {
      return errorResponse("The checkout return URL must use HTTPS.", 503);
    }
    origin = configuredOrigin.origin;
  } catch {
    return errorResponse("Checkout return URL is not configured correctly.", 503);
  }

  try {
    if (gateway === "stripe") {
      const secretKey = readServerEnv("STRIPE_SECRET_KEY");
      if (!secretKey) {
        return errorResponse("Stripe checkout is not configured on this server.", 503);
      }

      const stripe = new Stripe(secretKey);
      const session = await stripe.checkout.sessions.create({
        ui_mode: "embedded",
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: currency.toLowerCase(),
              unit_amount: amount,
              product_data: {
                name: `HookTos billboard · ${parsed.data.duration === "week" ? "1 week" : "1 month"}`,
                description: `Ad space #${parsed.data.slot}${bannerName ? ` · ${bannerName}` : ""}`,
              },
            },
          },
        ],
        return_url: `${origin}/directory?success=true&provider=stripe&session_id={CHECKOUT_SESSION_ID}`,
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

    const razorpay = new Razorpay({
      key_id: credentials.keyId,
      key_secret: credentials.keySecret,
    });
    const order = await razorpay.orders.create({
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
      amount,
      currency: order.currency,
      keyId: credentials.keyId,
    });
  } catch (error) {
    console.error(`[ad checkout] ${gateway} checkout creation failed:`, error);
    if (gateway === "razorpay" && isRazorpayAuthenticationError(error)) {
      return errorResponse(
        RAZORPAY_AUTHENTICATION_ERROR_MESSAGE,
        401,
      );
    }
    return errorResponse(
      "Unable to start checkout. Please try again.",
      gateway === "razorpay" ? 500 : 502,
    );
  }
}
