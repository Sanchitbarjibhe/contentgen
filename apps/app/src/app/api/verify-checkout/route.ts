import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import type { Orders } from "razorpay/dist/types/orders";
import Stripe from "stripe";
import { z } from "zod";
import { ANON_ID_COOKIE } from "@/lib/anonymous";
import { applyPlanPayment } from "@/lib/plan-payments.server";
import {
  PRO_MONTHLY_AMOUNT_PAISE,
  PRO_MONTHLY_AMOUNT_USD_CENTS,
} from "@/lib/plan-pricing";
import { isLiveOneRupeeTestEnabled } from "@/lib/live-payment-test.server";
import {
  getRazorpayCredentials,
  getRazorpayCredentialsError,
  isRazorpayAuthenticationError,
  RAZORPAY_AUTHENTICATION_ERROR_MESSAGE,
  verifyRazorpayPaymentSignature,
} from "@hooktos/payments/razorpay";

export const runtime = "nodejs";

const ONE_RUPEE_TEST_AMOUNT_PAISE = 100;
const RequestSchema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().regex(/^[a-fA-F0-9]{64}$/),
}).strict();

function getProPlanOrder(order: Orders.RazorpayOrder, anonId: string | undefined) {
  const isOneRupeeTest = order.notes?.paymentTest === "one-rupee";
  const expectedAmount = isOneRupeeTest
    ? ONE_RUPEE_TEST_AMOUNT_PAISE
    : PRO_MONTHLY_AMOUNT_PAISE;
  if (
    order.status !== "paid" ||
    order.currency !== "INR" ||
    Number(order.amount) !== expectedAmount ||
    (isOneRupeeTest && !isLiveOneRupeeTestEnabled()) ||
    order.receipt?.startsWith("pro-") !== true ||
    order.notes?.product !== "pro-plan" ||
    typeof order.notes?.anonId !== "string" ||
    !anonId ||
    order.notes.anonId !== anonId
  ) {
    return null;
  }
  return { anonId };
}

export async function GET(request: NextRequest) {
  const provider = request.nextUrl.searchParams.get("provider");
  const sessionId = request.nextUrl.searchParams.get("session_id");
  if (provider !== "stripe" || !sessionId) {
    return NextResponse.json(
      { error: "Payment provider or checkout reference is invalid." },
      { status: 400 },
    );
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: "Stripe payment verification is not configured." },
      { status: 503 },
    );
  }

  try {
    const session = await new Stripe(secretKey).checkout.sessions.retrieve(sessionId);
    const anonId = request.cookies.get(ANON_ID_COOKIE)?.value;
    const paymentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id;
    if (
      !anonId ||
      session.client_reference_id !== anonId ||
      session.metadata?.anonId !== anonId ||
      session.metadata?.product !== "pro-plan" ||
      session.mode !== "payment" ||
      session.status !== "complete" ||
      session.payment_status !== "paid" ||
      session.currency !== "usd" ||
      session.amount_total !== PRO_MONTHLY_AMOUNT_USD_CENTS ||
      !paymentId
    ) {
      return NextResponse.json(
        { error: "The Stripe payment could not be verified for this browser." },
        { status: 409 },
      );
    }

    const expiresAt = await applyPlanPayment(anonId, session.id, paymentId, new Date());
    if (!expiresAt) {
      return NextResponse.json(
        { error: "This payment has already been applied to another account." },
        { status: 409 },
      );
    }
    return NextResponse.redirect(
      new URL("/?pro_payment=success", request.nextUrl.origin),
    );
  } catch (error) {
    console.error("[pro checkout] Stripe payment verification failed:", error);
    return NextResponse.json(
      { error: "Unable to verify payment. Please contact support if you were charged." },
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

    const proPlan = getProPlanOrder(
      order,
      request.cookies.get(ANON_ID_COOKIE)?.value,
    );
    if (!proPlan) {
      return NextResponse.json(
        { error: "The payment order is not a recognized HookTos Pro checkout." },
        { status: 409 },
      );
    }

    const expiresAt = await applyPlanPayment(
      proPlan.anonId,
      order.id,
      payment.id,
      new Date(),
    );
    if (!expiresAt) {
      return NextResponse.json(
        { error: "This payment has already been applied to another account." },
        { status: 409 },
      );
    }
    return NextResponse.json({
      verified: true,
      plan: "PRO",
      expiresAt: expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("[pro checkout] Razorpay payment verification failed:", error);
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
