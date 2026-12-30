import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import type { Orders } from "razorpay/dist/types/orders";
import Stripe from "stripe";
import { z } from "zod";
import { AD_PRICING } from "@/lib/ad-pricing";
import {
  getRazorpayCredentials,
  getRazorpayCredentialsError,
  isRazorpayAuthenticationError,
  RAZORPAY_AUTHENTICATION_ERROR_MESSAGE,
  verifyRazorpayPaymentSignature,
} from "@hooktos/payments/razorpay";
import {
  createResourceEntitlementToken,
  getResourceEntitlementCookieName,
  PREMIUM_RESOURCE_COOKIE_MAX_AGE,
} from "@/data/premium-resource-entitlements.server";
import { getPremiumResourceConfig } from "@/data/premium-resources.server";
import { PREMIUM_PROMPT_PACK } from "@/data/premium-prompt-pack-config";
import { PREMIUM_1000_HOOKS_TEMPLATE } from "@/data/premium-1000-hooks-template";
import { isSameWebOriginRequest } from "@/lib/request-origin";

export const runtime = "nodejs";

const RequestSchema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().regex(/^[a-fA-F0-9]{64}$/),
}).strict();

function isBillboardOrder(order: Orders.RazorpayOrder) {
  const duration = order.notes?.duration;
  const slot = Number(order.notes?.slot);
  return (
    order.status === "paid" &&
    order.currency === "INR" &&
    order.receipt?.startsWith("ad-") === true &&
    Number.isInteger(slot) &&
    slot >= 1 &&
    slot <= 8 &&
    (duration === "week" || duration === "month") &&
    Number(order.amount) === AD_PRICING[duration].INR
  );
}

function getPremiumResourceOrder(order: Orders.RazorpayOrder) {
  const slug = order.notes?.slug;
  const legacyCategory =
    order.notes?.product === "premium-prompt-pack"
      ? "prompt-packs"
      : order.notes?.product === "premium-1000-hooks-template"
        ? "templates"
        : undefined;
  const current =
    order.notes?.product === "premium-resource" &&
    order.receipt?.startsWith("resource-") === true;
  const legacy =
    (order.notes?.product === "premium-prompt-pack" &&
      slug === PREMIUM_PROMPT_PACK.slug &&
      order.receipt?.startsWith("pack-") === true) ||
    (order.notes?.product === "premium-1000-hooks-template" &&
      slug === PREMIUM_1000_HOOKS_TEMPLATE.slug &&
      order.receipt?.startsWith("hooks-") === true);
  const category = current ? order.notes?.category : legacyCategory;
  if (
    order.status !== "paid" ||
    (!current && !legacy) ||
    typeof category !== "string" ||
    typeof slug !== "string"
  ) {
    return null;
  }

  const config = getPremiumResourceConfig(category, slug);
  if (
    !config ||
    order.currency !== config.resource.price.currency ||
    Number(order.amount) !== config.resource.price.amount
  ) {
    return null;
  }
  return { category, slug };
}

export async function GET(request: NextRequest) {
  const provider = request.nextUrl.searchParams.get("provider");
  const sessionId = request.nextUrl.searchParams.get("session_id");
  const orderId = request.nextUrl.searchParams.get("order_id");
  try {
    if (provider === "stripe" && sessionId) {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      if (!secretKey) {
        return NextResponse.json(
          { error: "Stripe payment verification is not configured." },
          { status: 503 },
        );
      }
      const session = await new Stripe(secretKey).checkout.sessions.retrieve(sessionId);
      const currency = session.currency?.toUpperCase();
      const duration = session.metadata?.duration;
      const slot = Number(session.metadata?.slot);
      const validCurrency = currency === "USD" || currency === "EUR" || currency === "INR";
      const validDuration = duration === "week" || duration === "month";
      const verified =
        session.mode === "payment" &&
        session.payment_status === "paid" &&
        Number.isInteger(slot) &&
        slot >= 1 &&
        slot <= 8 &&
        validCurrency &&
        validDuration &&
        session.amount_total === AD_PRICING[duration][currency];
      return NextResponse.json({ verified });
    }

    if (provider === "razorpay" && orderId) {
      const credentials = getRazorpayCredentials();
      if (!credentials) {
        return NextResponse.json(
          {
            error:
              getRazorpayCredentialsError() ??
              "Razorpay credentials are unavailable.",
          },
          { status: 500 },
        );
      }
      const order = await new Razorpay({
        key_id: credentials.keyId,
        key_secret: credentials.keySecret,
      }).orders.fetch(orderId);
      return NextResponse.json({ verified: isBillboardOrder(order) });
    }
    return NextResponse.json(
      { error: "Payment provider or checkout reference is invalid." },
      { status: 400 },
    );
  } catch (error) {
    console.error("[marketplace checkout] unable to confirm checkout return:", error);
    if (provider === "razorpay" && isRazorpayAuthenticationError(error)) {
      return NextResponse.json(
        { error: RAZORPAY_AUTHENTICATION_ERROR_MESSAGE },
        { status: 401 },
      );
    }
    return NextResponse.json(
      { error: "Unable to confirm payment status. Please refresh or contact support." },
      { status: 502 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isSameWebOriginRequest(request)) {
    return NextResponse.json(
      { error: "Payment verification requests must come from this site." },
      { status: 403 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Razorpay payment details." },
      { status: 400 },
    );
  }
  const credentials = getRazorpayCredentials();
  if (!credentials) {
    return NextResponse.json(
      {
        error:
          getRazorpayCredentialsError() ??
          "Razorpay credentials are unavailable.",
      },
      { status: 500 },
    );
  }

  try {
    if (
      !verifyRazorpayPaymentSignature(
        parsed.data.razorpay_order_id,
        parsed.data.razorpay_payment_id,
        parsed.data.razorpay_signature,
        credentials.keySecret,
      )
    ) {
      return NextResponse.json(
        { error: "Razorpay payment signature is invalid." },
        { status: 400 },
      );
    }

    const razorpay = new Razorpay({
      key_id: credentials.keyId,
      key_secret: credentials.keySecret,
    });
    const [payment, order] = await Promise.all([
      razorpay.payments.fetch(parsed.data.razorpay_payment_id),
      razorpay.orders.fetch(parsed.data.razorpay_order_id),
    ]);
    if (
      payment.order_id !== parsed.data.razorpay_order_id ||
      payment.status !== "captured" ||
      payment.currency !== order.currency ||
      Number(payment.amount) !== Number(order.amount)
    ) {
      return NextResponse.json(
        { error: "The payment has not been captured for this order." },
        { status: 409 },
      );
    }

    if (isBillboardOrder(order)) {
      return NextResponse.json({ verified: true });
    }
    const resource = getPremiumResourceOrder(order);
    if (!resource) {
      return NextResponse.json(
        { error: "The payment order is not a recognized HookTos checkout." },
        { status: 409 },
      );
    }

    const expiresAt = Date.now() + PREMIUM_RESOURCE_COOKIE_MAX_AGE * 1000;
    const token = createResourceEntitlementToken(
      resource.slug,
      expiresAt,
      credentials.keySecret,
    );
    const response = NextResponse.json({
      verified: true,
      resourceSlug: resource.slug,
      category: resource.category,
    });
    response.cookies.set(
      getResourceEntitlementCookieName(resource.slug),
      token,
      {
        httpOnly: true,
        maxAge: PREMIUM_RESOURCE_COOKIE_MAX_AGE,
        path: "/web/resources",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    );
    return response;
  } catch (error) {
    console.error("[marketplace checkout] Razorpay payment verification failed:", error);
    if (isRazorpayAuthenticationError(error)) {
      return NextResponse.json(
        { error: RAZORPAY_AUTHENTICATION_ERROR_MESSAGE },
        { status: 401 },
      );
    }
    return NextResponse.json(
      { error: "Unable to verify payment. Please contact support if you were charged." },
      { status: 502 },
    );
  }
}
