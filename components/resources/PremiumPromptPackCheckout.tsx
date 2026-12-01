"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, LockKeyhole, Sparkles } from "lucide-react";
import type { RazorpayPaymentResponse } from "@/lib/razorpay-types";
import { PREMIUM_PROMPT_PACK } from "@/data/resources";

type PremiumPrompt = {
  title: string;
  content: string;
};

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

function isPremiumPrompt(value: unknown): value is PremiumPrompt {
  return (
    isRecord(value) &&
    typeof value.title === "string" &&
    typeof value.content === "string"
  );
}

export default function PremiumPromptPackCheckout({
  initialPrompts = [],
  compact = false,
  initiallyUnlocked = false,
}: {
  initialPrompts?: PremiumPrompt[];
  compact?: boolean;
  initiallyUnlocked?: boolean;
}) {
  const router = useRouter();
  const [prompts, setPrompts] = useState(initialPrompts);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: PREMIUM_PROMPT_PACK.price.currency,
    maximumFractionDigits: 0,
  }).format(PREMIUM_PROMPT_PACK.price.amount / 100);

  async function copyAllPrompts() {
    try {
      await navigator.clipboard.writeText(
        prompts.map((prompt) => `${prompt.title}\n${prompt.content}`).join("\n\n"),
      );
      setCopied(true);
      setMessage("All eight prompts copied to your clipboard.");
    } catch (error) {
      console.error("[premium prompt pack] unable to copy prompts:", error);
      setCopied(false);
      setMessage("Could not copy prompts. Check clipboard permissions and try again.");
    }
  }

  async function startCheckout() {
    if (loading) return;
    setLoading(true);
    setMessage("");

    try {
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        throw new Error("Razorpay Checkout could not be loaded. Check your connection and try again.");
      }

      const orderResponse = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: "premium-prompt-pack",
          slug: PREMIUM_PROMPT_PACK.slug,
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
        description: "Ultimate Viral Hooks & Short-Form Script Prompt Pack (Pro)",
        theme: { color: "#7c3aed" },
        handler: (payment) => {
          void verifyPayment(payment);
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setMessage("Checkout was cancelled. Your card has not been unlocked.");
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
      console.error("[premium prompt pack] checkout could not start:", error);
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
      const response = await fetch("/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payment),
      });
      const body: unknown = await response.json().catch(() => null);
      if (
        !response.ok ||
        !isRecord(body) ||
        body.verified !== true ||
        body.product !== "premium-prompt-pack" ||
        !Array.isArray(body.prompts) ||
        !body.prompts.every(isPremiumPrompt)
      ) {
        throw new Error(
          getErrorMessage(
            body,
            "Payment could not be verified. Please contact support if you were charged.",
          ),
        );
      }

      setPrompts(body.prompts);
      setCopied(false);
      setMessage("Payment verified. Your Premium Prompt Pack is unlocked.");
      if (compact) router.refresh();
    } catch (error) {
      console.error("[premium prompt pack] payment verification failed:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to verify payment. Please contact support if you were charged.",
      );
    } finally {
      setLoading(false);
    }
  }

  const isUnlocked = prompts.length > 0 || initiallyUnlocked;

  if (compact && isUnlocked) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-1.5 text-xs font-semibold text-emerald-200">
          <Check aria-hidden="true" className="size-4" />
          Unlocked
        </span>
        <Link
          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
          href={`/resources/prompt-packs/${PREMIUM_PROMPT_PACK.slug}`}
        >
          View prompts
        </Link>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="flex flex-col items-start gap-2">
        <button
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={loading}
          onClick={() => void startCheckout()}
          type="button"
        >
          <LockKeyhole aria-hidden="true" className="size-4" />
          {loading ? "Processing…" : `Buy / Unlock Pack · ${price}`}
        </button>
        {message && (
          <p aria-live="polite" className="text-xs text-amber-200" role="alert">
            {message}
          </p>
        )}
      </div>
    );
  }

  if (prompts.length > 0) {
    return (
      <section
        aria-labelledby="premium-pack-unlocked"
        className="space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-200">
              <Check aria-hidden="true" className="size-4" />
              Premium pack unlocked
            </p>
            <h2 className="mt-2 text-lg font-bold text-white" id="premium-pack-unlocked">
              Your eight copy-ready prompts
            </h2>
          </div>
          <button
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
            onClick={() => void copyAllPrompts()}
            type="button"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Copied all prompts" : "Copy all prompts"}
          </button>
        </div>
        <div className="space-y-4">
          {prompts.map((prompt) => (
            <article
              className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5 sm:p-6"
              key={prompt.title}
            >
              <h3 className="font-semibold text-white">{prompt.title}</h3>
              <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-7 text-slate-300">
                {prompt.content}
              </pre>
            </article>
          ))}
        </div>
        {message && (
          <p aria-live="polite" className="text-sm text-emerald-300" role="status">
            {message}
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-violet-400/20 bg-violet-400/[0.05] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-violet-300/10 px-3 py-1 text-xs font-semibold text-violet-100">
            <LockKeyhole aria-hidden="true" className="size-3.5" />
            PREMIUM · {price}
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">
            Unlock eight complete, copy-ready prompts
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Get focused prompt workflows for AI and SaaS demos, viral-hook angles,
            re-hooks, script outlines, creator stories, platform adaptation, and
            high-intent calls to action. Payment is verified on our server before
            the prompts are revealed.
          </p>
        </div>
        <Sparkles aria-hidden="true" className="size-6 shrink-0 text-violet-200" />
      </div>
      <button
        className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={loading}
        onClick={() => void startCheckout()}
        type="button"
      >
        <LockKeyhole aria-hidden="true" className="size-4" />
        {loading ? "Processing…" : `Buy / Unlock Pack · ${price}`}
      </button>
      {message && (
        <p
          aria-live="polite"
          className="mt-4 text-sm text-amber-200"
          role="alert"
        >
          {message}
        </p>
      )}
    </section>
  );
}
