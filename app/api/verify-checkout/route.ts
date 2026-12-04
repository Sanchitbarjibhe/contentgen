import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import Razorpay from "razorpay";
import type { Orders } from "razorpay/dist/types/orders";
import { validatePaymentVerification } from "razorpay/dist/utils/razorpay-utils";
import Stripe from "stripe";
import { z } from "zod";
import { AD_PRICING } from "@/lib/ad-pricing";
import { prisma } from "@/lib/prisma";
import {
  ANON_ID_COOKIE,
  FREE_CREDITS,
} from "@/lib/anonymous";
import {
  PRO_MONTHLY_AMOUNT_PAISE,
  PRO_MONTHLY_AMOUNT_USD_CENTS,
} from "@/lib/plan-pricing";
import { PREMIUM_PROMPT_PACK } from "@/data/premium-prompt-pack-config";
import { PREMIUM_1000_HOOKS_TEMPLATE } from "@/data/premium-1000-hooks-template";
import {
  getRazorpayCredentials,
  RAZORPAY_MISSING_CREDENTIALS_MESSAGE,
} from "@/lib/razorpay-config";
import {
  createResourceEntitlementToken,
  getResourceEntitlementCookieName,
  PREMIUM_RESOURCE_COOKIE_MAX_AGE,
} from "@/data/premium-resource-entitlements.server";
import {
  getPremiumResourceConfig,
} from "@/data/premium-resources.server";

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

function getPremiumResourceOrder(order: Orders.RazorpayOrder) {
  const slug = order.notes?.slug;
  const legacyCategory =
    order.notes?.product === "premium-prompt-pack"
      ? "prompt-packs"
      : order.notes?.product === "premium-1000-hooks-template"
        ? "templates"
        : undefined;
  const isCurrentOrder =
    order.notes?.product === "premium-resource" &&
    order.receipt?.startsWith("resource-") === true;
  const isLegacyOrder =
    (order.notes?.product === "premium-prompt-pack" &&
      slug === PREMIUM_PROMPT_PACK.slug &&
      order.receipt?.startsWith("pack-") === true) ||
    (order.notes?.product === "premium-1000-hooks-template" &&
      slug === PREMIUM_1000_HOOKS_TEMPLATE.slug &&
      order.receipt?.startsWith("hooks-") === true);
  const category = isCurrentOrder
    ? order.notes?.category
    : legacyCategory;
  if (
    order.status !== "paid" ||
    (!isCurrentOrder && !isLegacyOrder) ||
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

function getProPlanOrder(order: Orders.RazorpayOrder, anonId: string | undefined) {
  if (
    order.status !== "paid" ||
    order.currency !== "INR" ||
    Number(order.amount) !== PRO_MONTHLY_AMOUNT_PAISE ||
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

function addOneMonth(date: Date) {
  const expiresAt = new Date(date);
  const day = expiresAt.getUTCDate();
  expiresAt.setUTCDate(1);
  expiresAt.setUTCMonth(expiresAt.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(
    expiresAt.getUTCFullYear(),
    expiresAt.getUTCMonth() + 1,
    0,
  )).getUTCDate();
  expiresAt.setUTCDate(Math.min(day, lastDay));
  return expiresAt;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

async function verifiedPlanPayment(
  userId: string,
  orderId: string,
  paymentId: string,
  now: Date,
) {
  const existing = await prisma.planPayment.findUnique({
    where: { razorpayPaymentId: paymentId },
  });
  if (existing) {
    if (existing.userId !== userId || existing.razorpayOrderId !== orderId) {
      return null;
    }
    return existing.expiresAt;
  }

  const expiresAt = addOneMonth(now);
  try {
    await prisma.$transaction(async (tx) => {
      await tx.planPayment.create({
        data: {
          userId,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          expiresAt,
        },
      });
      await tx.userUsage.upsert({
        where: { userId },
        create: {
          userId,
          isPremium: true,
          premiumExpiresAt: expiresAt,
        },
        update: {
          isPremium: true,
          premiumExpiresAt: expiresAt,
          freeCreditsLeft: FREE_CREDITS,
          lastResetDate: now,
        },
      });
    });
    return expiresAt;
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;

    const duplicate = await prisma.planPayment.findUnique({
      where: { razorpayPaymentId: paymentId },
    });
    if (
      duplicate?.userId === userId &&
      duplicate.razorpayOrderId === orderId
    ) {
      return duplicate.expiresAt;
    }
    return null;
  }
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
      if (session.metadata?.product === "pro-plan") {
        const anonId = request.cookies.get(ANON_ID_COOKIE)?.value;
        const paymentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id;
        if (
          !anonId ||
          session.client_reference_id !== anonId ||
          session.metadata.anonId !== anonId ||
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

        const expiresAt = await verifiedPlanPayment(
          anonId,
          session.id,
          paymentId,
          new Date(),
        );
        if (!expiresAt) {
          return NextResponse.json(
            { error: "This payment has already been applied to another account." },
            { status: 409 },
          );
        }

        return NextResponse.redirect(
          new URL("/dashboard?pro_payment=success", request.nextUrl.origin),
        );
      }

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

    const premiumResource = getPremiumResourceOrder(order);
    if (premiumResource) {
      const expiresAt = Date.now() + PREMIUM_RESOURCE_COOKIE_MAX_AGE * 1000;
      const token = createResourceEntitlementToken(
        premiumResource.slug,
        expiresAt,
        credentials.keySecret,
      );
      const response = NextResponse.json({
        verified: true,
        resourceSlug: premiumResource.slug,
        category: premiumResource.category,
      });
      response.cookies.set(
        getResourceEntitlementCookieName(premiumResource.slug),
        token,
        {
          httpOnly: true,
          maxAge: PREMIUM_RESOURCE_COOKIE_MAX_AGE,
          path: "/resources",
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        },
      );
      return response;
    }

    const anonId = request.cookies.get(ANON_ID_COOKIE)?.value;
    const proPlan = getProPlanOrder(order, anonId);
    if (proPlan) {
      const expiresAt = await verifiedPlanPayment(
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
