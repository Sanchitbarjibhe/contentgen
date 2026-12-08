import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { applyPlanPayment } from "@/lib/plan-payments.server";
import { PRO_MONTHLY_AMOUNT_PAISE } from "@/lib/plan-pricing";
import { isLiveOneRupeeTestEnabled } from "@/lib/live-payment-test.server";
import { readServerEnv } from "@/lib/server-env";

export const runtime = "nodejs";

const ONE_RUPEE_TEST_AMOUNT_PAISE = 100;

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getEntity(payload: JsonRecord, name: string) {
  const data = payload.payload;
  if (!isRecord(data)) return undefined;
  const entity = data[name];
  if (!isRecord(entity)) return undefined;
  const nested = entity.entity;
  return isRecord(nested) ? nested : undefined;
}

function getString(record: JsonRecord | undefined, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function verifyWebhookSignature(body: string, signature: string, secret: string) {
  if (!/^[a-fA-F0-9]{64}$/.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(body, "utf8").digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(expected, received);
}

function isProPlanPayment(
  event: string,
  order: JsonRecord | undefined,
  payment: JsonRecord | undefined,
) {
  if (!payment || getString(payment, "status") !== "captured") return false;

  const notes = order?.notes ?? payment.notes;
  const isOneRupeeTest =
    isRecord(notes) && getString(notes, "paymentTest") === "one-rupee";
  const expectedAmount = isOneRupeeTest
    ? ONE_RUPEE_TEST_AMOUNT_PAISE
    : PRO_MONTHLY_AMOUNT_PAISE;
  const amount = Number(payment.amount);
  if (
    amount < 100 ||
    amount !== expectedAmount ||
    getString(payment, "currency") !== "INR" ||
    (isOneRupeeTest && !isLiveOneRupeeTestEnabled())
  ) {
    return false;
  }

  if (event === "order.paid") {
    return (
      !!order &&
      getString(order, "id") === getString(payment, "order_id") &&
      getString(order, "status") === "paid" &&
      Number(order.amount) === expectedAmount &&
      getString(order, "currency") === "INR" &&
      getString(order, "receipt")?.startsWith("pro-") === true
    );
  }

  if (event === "payment.captured" && order) {
    return (
      getString(order, "id") === getString(payment, "order_id") &&
      Number(order.amount) === expectedAmount &&
      getString(order, "currency") === "INR" &&
      getString(order, "receipt")?.startsWith("pro-") === true
    );
  }

  return event === "payment.captured";
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("x-razorpay-signature")?.trim();
  const secret = readServerEnv("RAZORPAY_WEBHOOK_SECRET");

  if (!signature || !secret || !verifyWebhookSignature(body, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  if (!isRecord(payload)) {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  const event = getString(payload, "event");
  if (event !== "payment.captured" && event !== "order.paid") {
    console.info(`[razorpay webhook] Ignored event: ${event ?? "unknown"}`);
    return NextResponse.json({ received: true });
  }

  const order = getEntity(payload, "order");
  const payment = getEntity(payload, "payment");
  const notes =
    (event === "order.paid" ? order?.notes : payment?.notes) ??
    order?.notes ??
    payment?.notes;
  const orderId =
    getString(payment, "order_id") ?? getString(order, "id");
  const paymentId = getString(payment, "id");
  const userId =
    isRecord(notes) && (getString(notes, "anonId") ?? getString(notes, "userId"));

  if (
    !isProPlanPayment(event, order, payment) ||
    !orderId ||
    !paymentId ||
    !userId ||
    !isRecord(notes) ||
    getString(notes, "product") !== "pro-plan"
  ) {
    console.info(`[razorpay webhook] Ignored non-PRO or incomplete ${event} event.`);
    return NextResponse.json({ received: true });
  }

  try {
    const expiresAt = await applyPlanPayment(userId, orderId, paymentId, new Date());
    if (!expiresAt) {
      console.warn("[razorpay webhook] Payment reference is already associated with another account.");
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[razorpay webhook] Payment processing failed:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
