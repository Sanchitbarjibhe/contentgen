"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Check, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  PRO_MONTHLY_PRICE_INR,
  PRO_MONTHLY_PRICE_USD,
} from "@/lib/plan-pricing";
import type { RazorpayPaymentResponse } from "@hooktos/types/razorpay";

type Region = "IN" | "US";

interface RazorpayCheckoutOrder {
  gateway: "razorpay";
  orderId: string;
  amount: number;
  currency: "INR";
  keyId: string;
}

interface StripeCheckoutSession {
  gateway: "stripe";
  url: string;
}

interface VerificationResponse {
  verified: true;
  plan: "PRO";
  expiresAt: string;
}

interface PaywallModalProps {
  open: boolean;
  onClose: () => void;
  onUpgraded: (expiresAt: string) => void;
}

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
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorMessage(value: unknown, fallback: string) {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : fallback;
}

function isRazorpayOrder(value: unknown): value is RazorpayCheckoutOrder {
  return (
    isRecord(value) &&
    value.gateway === "razorpay" &&
    typeof value.orderId === "string" &&
    typeof value.amount === "number" &&
    value.currency === "INR" &&
    typeof value.keyId === "string"
  );
}

function isStripeSession(value: unknown): value is StripeCheckoutSession {
  return (
    isRecord(value) &&
    value.gateway === "stripe" &&
    typeof value.url === "string"
  );
}

function isVerificationResponse(value: unknown): value is VerificationResponse {
  return (
    isRecord(value) &&
    value.verified === true &&
    value.plan === "PRO" &&
    typeof value.expiresAt === "string"
  );
}

function getBrowserRegion(): Region {
  if (typeof window === "undefined") return "US";

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const locales = navigator.languages.length ? navigator.languages : [navigator.language];
  return timeZone === "Asia/Kolkata" ||
    locales.some((locale) => /^(en-IN|hi-IN)(-|$)/i.test(locale))
    ? "IN"
    : "US";
}

export function PaywallModal({ open, onClose, onUpgraded }: PaywallModalProps) {
  const router = useRouter();
  const [region, setRegion] = useState<Region>(getBrowserRegion);
  const [loading, setLoading] = useState(false);
  const [allowOneRupeeTest, setAllowOneRupeeTest] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageIsError, setMessageIsError] = useState(false);
  const manuallySelectedRegion = useRef(false);
  const loadingRef = useRef(false);

  function setCheckoutLoading(nextLoading: boolean) {
    loadingRef.current = nextLoading;
    setLoading(nextLoading);
  }

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    document.body.style.overflow = "hidden";
    setMessage(null);
    setMessageIsError(false);
    setAllowOneRupeeTest(false);
    void fetch("/api/region", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Region lookup failed with status ${response.status}.`);
        }
        const payload: unknown = await response.json();
        if (
          !manuallySelectedRegion.current &&
          isRecord(payload) &&
          payload.country === "IN"
        ) {
          setRegion("IN");
        } else if (
          !manuallySelectedRegion.current &&
          isRecord(payload) &&
          typeof payload.country === "string" &&
          /^[A-Z]{2}$/.test(payload.country)
        ) {
          setRegion("US");
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error("[pro checkout] unable to detect user region:", error);
        }
      });

    void fetch("/api/checkout-config", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Checkout settings lookup failed with status ${response.status}.`);
        }
        const payload: unknown = await response.json();
        setAllowOneRupeeTest(
          isRecord(payload) && payload.allowOneRupeeTest === true,
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error("[pro checkout] unable to load checkout settings:", error);
        }
      });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loadingRef.current) onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      controller.abort();
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  async function startCheckout(testOneRupee = false) {
    if (loading) return;
    setCheckoutLoading(true);
    setMessage(null);
    setMessageIsError(false);

    try {
      const response = await fetch("/api/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: "pro-plan",
          country: testOneRupee ? "IN" : region,
          ...(testOneRupee ? { testOneRupee: true } : {}),
        }),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          getErrorMessage(body, "Unable to initialize Pro checkout. Please try again."),
        );
      }

      if (isStripeSession(body)) {
        window.location.assign(body.url);
        return;
      }
      if (!isRazorpayOrder(body)) {
        throw new Error("The checkout response was invalid. Please try again.");
      }

      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        throw new Error("Razorpay Checkout could not be loaded. Check your connection and try again.");
      }

      let paymentFlowStarted = false;
      const checkout = new window.Razorpay({
        key: body.keyId,
        order_id: body.orderId,
        amount: body.amount,
        currency: body.currency,
        name: "HookTos AI",
        description: testOneRupee
          ? "Test ₹1 payment · Pro plan for one month"
          : `Pro plan · ₹${PRO_MONTHLY_PRICE_INR} for one month`,
        theme: { color: "#7c3aed" },
        handler: (payment) => {
          paymentFlowStarted = true;
          void verifyPayment(payment);
        },
        modal: {
          ondismiss: () => {
            if (!paymentFlowStarted) {
              setCheckoutLoading(false);
              setMessage("Checkout was cancelled. No payment was made.");
              setMessageIsError(false);
            }
          },
        },
      });
      checkout.on("payment.failed", (failure) => {
        paymentFlowStarted = true;
        setCheckoutLoading(false);
        setMessage(
          failure.error?.description ??
            "Payment failed. Please try again or choose another payment method.",
        );
        setMessageIsError(true);
      });
      checkout.open();
    } catch (error) {
      console.error("[pro checkout] unable to start payment:", error);
      setCheckoutLoading(false);
      setMessage(
        error instanceof Error ? error.message : "Unable to start checkout. Please try again.",
      );
      setMessageIsError(true);
    }
  }

  async function verifyPayment(payment: RazorpayPaymentResponse) {
    setCheckoutLoading(true);
    setMessage("Payment received. Verifying your Pro plan…");
    setMessageIsError(false);

    try {
      const response = await fetch("/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payment),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok || !isVerificationResponse(body)) {
        throw new Error(
          getErrorMessage(
            body,
            "Payment could not be verified. Please contact support if you were charged.",
          ),
        );
      }

      onUpgraded(body.expiresAt);
      router.refresh();
    } catch (error) {
      console.error("[pro checkout] payment verification failed:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to verify payment. Please contact support if you were charged.",
      );
      setMessageIsError(true);
    } finally {
      setCheckoutLoading(false);
    }
  }

  const price = region === "IN"
    ? `₹${PRO_MONTHLY_PRICE_INR}`
    : `$${PRO_MONTHLY_PRICE_USD.toFixed(2)} USD`;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-title"
            className="relative w-full max-w-md rounded-2xl border border-slate-700/70 bg-[#0d1021] p-6 text-slate-100 shadow-2xl shadow-black/50 sm:p-8"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label="Close upgrade dialog"
              className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
            >
              <X className="size-5" />
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-200">
              <Sparkles className="size-3.5" /> HOOKTOS PRO
            </span>
            <h2 id="upgrade-title" className="mt-4 text-2xl font-bold tracking-tight text-white">
              Upgrade to Pro
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Unlock unlimited hook generation and create without daily limits.
            </p>

            <div className="mt-5 flex items-end justify-between gap-4 rounded-xl border border-slate-700/60 bg-slate-900/60 p-4">
              <div>
                <p className="text-sm font-medium text-slate-200">Pro · one month</p>
                <p className="mt-1 text-xs text-slate-500">One-time payment, no auto-renewal</p>
              </div>
              <p className="whitespace-nowrap text-xl font-bold text-white">{price}</p>
            </div>

            <fieldset className="mt-5">
              <legend className="mb-2 text-xs font-medium text-slate-400">Billing region</legend>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ["IN", "India · INR"],
                  ["US", "International · USD"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={region === value}
                    disabled={loading}
                    onClick={() => {
                      manuallySelectedRegion.current = true;
                      setRegion(value);
                      setMessage(null);
                    }}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      region === value
                        ? "border-indigo-400/60 bg-indigo-500/15 text-indigo-200"
                        : "border-slate-700 bg-slate-900/40 text-slate-400 hover:border-slate-500"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <ul className="mt-5 space-y-3 text-sm text-slate-300">
              {[
                "Unlimited hook generations while Pro is active",
                "No daily generation cap",
                `Secure checkout with ${region === "IN" ? "Razorpay" : "Stripe"}`,
              ].map((benefit) => (
                <li key={benefit} className="flex items-center gap-2.5">
                  <Check className="size-4 shrink-0 text-emerald-400" />
                  {benefit}
                </li>
              ))}
            </ul>

            {message && (
              <p
                role={messageIsError ? "alert" : "status"}
                className={`mt-5 rounded-lg border px-3 py-2 text-sm ${
                  messageIsError
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                {message}
              </p>
            )}
            <Button
              type="button"
              size="lg"
              className="mt-6 w-full bg-indigo-600 text-white shadow-lg shadow-indigo-950/40 hover:bg-indigo-500"
              disabled={loading}
              onClick={() => void startCheckout()}
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              {loading ? "Processing..." : `Upgrade to Pro · ${price}`}
            </Button>
            {allowOneRupeeTest && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="mt-2 w-full text-amber-300 hover:text-amber-200"
                disabled={loading}
                onClick={() => void startCheckout(true)}
              >
                Test ₹1 Payment (Razorpay India)
              </Button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
