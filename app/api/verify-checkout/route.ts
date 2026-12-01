import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import type { Orders } from "razorpay/dist/types/orders";
import { validatePaymentVerification } from "razorpay/dist/utils/razorpay-utils";
import Stripe from "stripe";
import { z } from "zod";
import { AD_PRICING } from "@/lib/ad-pricing";
import {
  getRazorpayCredentials,
  RAZORPAY_MISSING_CREDENTIALS_MESSAGE,
} from "@/lib/razorpay-config";
import { PREMIUM_PROMPT_PACK } from "@/data/resources";
import {
  createPremiumPackEntitlementToken,
  PREMIUM_PROMPT_PACK_COOKIE,
  PREMIUM_PROMPT_PACK_COOKIE_MAX_AGE,
  PREMIUM_PROMPT_PACK_PROMPTS,
  PREMIUM_PROMPT_PACK_SLUG,
} from "@/data/premium-prompt-pack";

export const runtime = "nodejs";

const RequestSchema = z
  .object({
    razorpay_order_id: z.string().min(1).max(100),
    razorpay_payment_id: z.string().min(1).max(100),
    razorpay_signature: z.string().regex(/^[a-fA-F0-9]{64}$/),
  })
  .strict();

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

function isPremiumPromptPackOrder(order: Orders.RazorpayOrder) {
  return (
    order.status === "paid" &&
    order.currency === PREMIUM_PROMPT_PACK.price.currency &&
    order.receipt?.startsWith("pack-") === true &&
    order.notes?.product === "premium-prompt-pack" &&
    order.notes?.slug === PREMIUM_PROMPT_PACK_SLUG &&
    Number(order.amount) === PREMIUM_PROMPT_PACK.price.amount
  );
}

export async function GET(request: NextRequest) {
  const provider = request.nextUrl.searchParams.get("provider");
  const stripeSessionId = request.nextUrl.searchParams.get("session_id");
  const razorpayOrderId = request.nextUrl.searchParams.get("order_id");

  try {
    if (provider === "stripe" && stripeSessionId) {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      if (!secretKey) {
        return NextResponse.json(
          { error: "Stripe payment verification is not configured." },
          { status: 503 },
        );
      }
      const session = await new Stripe(secretKey).checkout.sessions.retrieve(
        stripeSessionId,
      );
      const currency = session.currency?.toUpperCase();
      const duration = session.metadata?.duration;
      const slot = Number(session.metadata?.slot);
      const validCurrency =
        currency === "USD" || currency === "EUR" || currency === "INR";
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

    if (provider === "razorpay" && razorpayOrderId) {
      const credentials = getRazorpayCredentials();
      if (!credentials) {
        return NextResponse.json(
          { error: RAZORPAY_MISSING_CREDENTIALS_MESSAGE },
          { status: 500 },
        );
      }
      const razorpay = new Razorpay({
        key_id: credentials.keyId,
        key_secret: credentials.keySecret,
      });
      const order = await razorpay.orders.fetch(razorpayOrderId);
      return NextResponse.json({ verified: isBillboardOrder(order) });
    }

    return NextResponse.json(
      { error: "Payment provider or checkout reference is invalid." },
      { status: 400 },
    );
  } catch (error) {
    console.error("[ad checkout] unable to confirm checkout return:", error);
    return NextResponse.json(
      { error: "Unable to confirm payment status. Please refresh or contact support." },
      { status: 502 },
    );
  }
}

export async function POST(request: NextRequest) {
  const originHeader = request.headers.get("origin");
  if (originHeader) {
    try {
      if (new URL(originHeader).origin !== request.nextUrl.origin) {
        return NextResponse.json(
          { error: "Payment verification requests must come from this site." },
          { status: 403 },
        );
      }
    } catch {
      return NextResponse.json({ error: "The request origin is invalid." }, { status: 403 });
    }
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Razorpay payment details." }, { status: 400 });
  }

  const credentials = getRazorpayCredentials();
  if (!credentials) {
    return NextResponse.json(
      { error: RAZORPAY_MISSING_CREDENTIALS_MESSAGE },
      { status: 500 },
    );
  }

  try {
    const isValid = validatePaymentVerification(
      {
        order_id: parsed.data.razorpay_order_id,
        payment_id: parsed.data.razorpay_payment_id,
      },
      parsed.data.razorpay_signature,
      credentials.keySecret,
    );

    if (!isValid) {
      return NextResponse.json({ error: "Razorpay payment signature is invalid." }, { status: 400 });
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

    if (isPremiumPromptPackOrder(order)) {
      const expiresAt = Date.now() + PREMIUM_PROMPT_PACK_COOKIE_MAX_AGE * 1000;
      const token = createPremiumPackEntitlementToken(
        PREMIUM_PROMPT_PACK_SLUG,
        expiresAt,
        credentials.keySecret,
      );
      const response = NextResponse.json({
        verified: true,
        product: "premium-prompt-pack",
        prompts: PREMIUM_PROMPT_PACK_PROMPTS,
      });
      response.cookies.set(PREMIUM_PROMPT_PACK_COOKIE, token, {
        httpOnly: true,
        maxAge: PREMIUM_PROMPT_PACK_COOKIE_MAX_AGE,
        path: "/resources",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
      return response;
    }

    return NextResponse.json(
      { error: "The payment order is not a recognized HookTos checkout." },
      { status: 409 },
    );
  } catch (error) {
    console.error("[ad checkout] Razorpay payment verification failed:", error);
    return NextResponse.json(
      { error: "Unable to verify payment. Please contact support if you were charged." },
      { status: 502 },
    );
  }
}
