import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import Stripe from "stripe";
import { z } from "zod";
import {
  ANON_COOKIE_MAX_AGE,
  ANON_ID_COOKIE,
  getOrCreateUsage,
  newAnonId,
} from "@/lib/anonymous";
import {
  getRazorpayCredentials,
  getRazorpayCredentialsError,
  isRazorpayAuthenticationError,
  RAZORPAY_AUTHENTICATION_ERROR_MESSAGE,
} from "@hooktos/payments/razorpay";
import {
  PRO_MONTHLY_AMOUNT_PAISE,
  PRO_MONTHLY_AMOUNT_USD_CENTS,
} from "@/lib/plan-pricing";
import { isLiveOneRupeeTestEnabled } from "@/lib/live-payment-test.server";

export const runtime = "nodejs";

const ONE_RUPEE_TEST_AMOUNT_PAISE = 100;
const RequestSchema = z.object({
  product: z.literal("pro-plan"),
  country: z.enum(["IN", "US"]).optional(),
  testOneRupee: z.literal(true).optional(),
}).strict();

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function detectCountry(request: NextRequest): "IN" | "US" {
  const country = (
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    ""
  ).toUpperCase();
  return country === "IN" ? "IN" : "US";
}

function getCheckoutOrigin(request: NextRequest) {
  try {
    const origin = new URL(
      process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin,
    );
    if (origin.protocol !== "https:" && origin.hostname !== "localhost") {
      return null;
    }
    return origin.origin;
  } catch {
    return null;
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

  const country = parsed.data.country ?? detectCountry(request);
  const testOneRupee = parsed.data.testOneRupee === true;
  if (testOneRupee && (!isLiveOneRupeeTestEnabled() || country !== "IN")) {
    return errorResponse("The ₹1 payment test is not enabled for this checkout.", 403);
  }

  const existingUserId = request.cookies.get(ANON_ID_COOKIE)?.value;
  const userId = existingUserId ?? newAnonId();
  const usage = await getOrCreateUsage(userId);
  if (usage.isPremium) {
    return errorResponse("Pro is already active for this browser.", 409);
  }

  const origin = getCheckoutOrigin(request);
  if (!origin) {
    return errorResponse("Checkout return URL is not configured correctly.", 503);
  }

  try {
    if (country === "US") {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      if (!secretKey) {
        return errorResponse("Stripe checkout is not configured on this server.", 503);
      }

      const session = await new Stripe(secretKey).checkout.sessions.create({
        mode: "payment",
        client_reference_id: userId,
        line_items: [{
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: PRO_MONTHLY_AMOUNT_USD_CENTS,
            product_data: {
              name: "HookTos AI Pro · 1 month",
              description: "One month of Pro access. Does not automatically renew.",
            },
          },
        }],
        success_url: `${origin}/api/verify-checkout?provider=stripe&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/?pro_payment=cancelled`,
        metadata: { product: "pro-plan", anonId: userId },
      });

      if (!session.url) {
        console.error("[pro checkout] Stripe did not return a hosted checkout URL.");
        return errorResponse("Unable to initialize Stripe checkout.", 502);
      }

      const response = NextResponse.json({ gateway: "stripe", url: session.url });
      if (!existingUserId) {
        response.cookies.set(ANON_ID_COOKIE, userId, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: ANON_COOKIE_MAX_AGE,
          path: "/",
        });
      }
      return response;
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
      response.cookies.set(ANON_ID_COOKIE, userId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: ANON_COOKIE_MAX_AGE,
        path: "/",
      });
    }
    return response;
  } catch (error) {
    console.error("[pro checkout] checkout creation failed:", error);
    if (isRazorpayAuthenticationError(error)) {
      return errorResponse(RAZORPAY_AUTHENTICATION_ERROR_MESSAGE, 401);
    }
    return errorResponse("Unable to start checkout. Please try again.", 502);
  }
}
