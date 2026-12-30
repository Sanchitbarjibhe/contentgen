"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { webPath } from "@hooktos/config/site";
import { useRouter } from "next/navigation";
import { Check, LockKeyhole, Sparkles } from "lucide-react";
import type { RazorpayPaymentResponse } from "@hooktos/types/razorpay";
import type { PremiumResourceCategory } from "@/data/resources";

type CheckoutOrder = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
};

let razorpayScriptPromise: Promise<boolean> | undefined;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;
  razorpayScriptPromise = new Promise<boolean>((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      razorpayScriptPromise = undefined;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getErrorMessage(value: unknown, fallback: string) {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : fallback;
}

function isCheckoutOrder(value: unknown): value is CheckoutOrder {
  return (
    isRecord(value) &&
    typeof value.orderId === "string" &&
    typeof value.amount === "number" &&
    value.currency === "INR" &&
    typeof value.keyId === "string"
  );
}

export default function PremiumResourceCheckout({
  resourceSlug,
  title,
  category,
  amountPaise,
  badgeLabel = "👑 Premium",
  preview,
  initiallyUnlocked = false,
  compact = false,
  children,
}: {
  resourceSlug: string;
  title: string;
  category: PremiumResourceCategory;
  amountPaise: number;
  badgeLabel?: string;
  preview: string;
  initiallyUnlocked?: boolean;
  compact?: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [unlocked, setUnlocked] = useState(initiallyUnlocked);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amountPaise / 100);

  async function startCheckout() {
    if (loading) return;
    setLoading(true);
    setMessage("");

    try {
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        throw new Error(
          "Razorpay Checkout could not be loaded. Check your connection and try again.",
        );
      }

      const orderResponse = await fetch(webPath("/api/create-order"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: "premium-resource",
          resourceSlug,
          category,
        }),
      });
      const orderBody: unknown = await orderResponse.json().catch(() => null);
      if (!orderResponse.ok || !isCheckoutOrder(orderBody)) {
        throw new Error(
          getErrorMessage(
            orderBody,
            "Unable to initialize checkout. Confirm Razorpay is configured and try again.",
          ),
        );
      }

      const checkout = new window.Razorpay({
        key: orderBody.keyId,
        order_id: orderBody.orderId,
        amount: orderBody.amount,
        currency: orderBody.currency,
        name: "HookTos AI",
        description: title,
        theme: { color: "#7c3aed" },
        handler: (payment) => void verifyPayment(payment),
        modal: {
          ondismiss: () => {
            setLoading(false);
            setMessage("Checkout was cancelled. No payment was unlocked.");
          },
        },
      });
      checkout.on("payment.failed", (failure) => {
        setLoading(false);
        setMessage(
          failure.error?.description ??
            "Payment failed. Please try again or choose another payment method.",
        );
      });
      checkout.open();
    } catch (error) {
      console.error(`[resource checkout] unable to start ${resourceSlug}:`, error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to start checkout. Please try again.",
      );
      setLoading(false);
    }
  }

  async function verifyPayment(payment: RazorpayPaymentResponse) {
    setLoading(true);
    setMessage("Payment received. Verifying your purchase…");
    try {
      const response = await fetch(webPath("/api/verify-payment"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payment),
      });
      const body: unknown = await response.json().catch(() => null);
      if (
        !response.ok ||
        !isRecord(body) ||
        body.verified !== true ||
        body.resourceSlug !== resourceSlug ||
        body.category !== category
      ) {
        throw new Error(
          getErrorMessage(
            body,
            "Payment could not be verified. Please contact support if you were charged.",
          ),
        );
      }

      setUnlocked(true);
      setMessage("Payment verified. Your resource is unlocked.");
      router.refresh();
    } catch (error) {
      console.error(`[resource checkout] verification failed for ${resourceSlug}:`, error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to verify payment. Please contact support if you were charged.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (unlocked) {
    if (compact) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-1.5 text-xs font-semibold text-emerald-200">
            <Check aria-hidden="true" className="size-4" /> Unlocked
          </span>
          <Link
            className="inline-flex min-h-9 items-center justify-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
            href={webPath(`/resources/${category}/${resourceSlug}`)}
          >
            View resource
          </Link>
        </div>
      );
    }
    return (
      <section className="space-y-5">
        {children ?? (
          <p aria-live="polite" className="text-sm text-emerald-300" role="status">
            Loading your unlocked resource…
          </p>
        )}
        {message && (
          <p aria-live="polite" className="text-sm text-emerald-300" role="status">
            {message}
          </p>
        )}
      </section>
    );
  }

  if (compact) {
    return (
      <div className="flex flex-col items-start gap-2">
        <button
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          disabled={loading}
          onClick={() => void startCheckout()}
          type="button"
        >
          <LockKeyhole aria-hidden="true" className="size-4" />
          {loading ? "Processing…" : `Buy / Unlock · ${price}`}
        </button>
        {message && (
          <p aria-live="polite" className="text-xs text-amber-200" role="alert">
            {message}
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-violet-400/20 bg-violet-400/[0.05] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-violet-300/10 px-3 py-1 text-xs font-semibold text-violet-100">
            <LockKeyhole aria-hidden="true" className="size-3.5" />
            {badgeLabel} · {price}
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">
            Unlock {title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">{preview}</p>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Payment is verified securely on our server before access is granted.
          </p>
        </div>
        <Sparkles aria-hidden="true" className="size-6 shrink-0 text-violet-200" />
      </div>
      <button
        className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        disabled={loading}
        onClick={() => void startCheckout()}
        type="button"
      >
        <LockKeyhole aria-hidden="true" className="size-4" />
        {loading ? "Processing…" : `Buy / Unlock · ${price}`}
      </button>
      {message && (
        <p aria-live="polite" className="mt-4 text-sm text-amber-200" role="alert">
          {message}
        </p>
      )}
    </section>
  );
}
