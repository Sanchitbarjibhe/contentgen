import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const RAZORPAY_MISSING_CREDENTIALS_MESSAGE =
  "Razorpay server credentials are missing. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET; never expose the secret with a NEXT_PUBLIC_ variable.";

export const RAZORPAY_INVALID_CREDENTIALS_MESSAGE =
  "Razorpay credentials are invalid or inconsistent. Use a valid rzp_test_... or rzp_live_... key ID, ensure any NEXT_PUBLIC_RAZORPAY_KEY_ID matches it, and use the matching server secret.";

export const RAZORPAY_AUTHENTICATION_ERROR_MESSAGE =
  "Razorpay rejected the server credentials. Confirm RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are a matching pair from the same Razorpay account and test/live mode.";

function isValidRazorpayKeyId(keyId: string) {
  return /^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId);
}

function readCredential(name: string) {
  const value = process.env[name]?.trim();
  if (!value) return undefined;

  const quote = value[0];
  if (
    (quote === "\"" || quote === "'") &&
    value[value.length - 1] === quote
  ) {
    return value.slice(1, -1).trim() || undefined;
  }

  return value;
}

export function getRazorpayCredentialsError() {
  const keyId = readCredential("RAZORPAY_KEY_ID");
  const keySecret = readCredential("RAZORPAY_KEY_SECRET");

  if (!keyId || !keySecret) return RAZORPAY_MISSING_CREDENTIALS_MESSAGE;

  const publicKeyId = readCredential("NEXT_PUBLIC_RAZORPAY_KEY_ID");
  if (
    !isValidRazorpayKeyId(keyId) ||
    (publicKeyId &&
      (!isValidRazorpayKeyId(publicKeyId) || publicKeyId !== keyId))
  ) {
    return RAZORPAY_INVALID_CREDENTIALS_MESSAGE;
  }

  return null;
}

export function getRazorpayCredentials() {
  const keyId = readCredential("RAZORPAY_KEY_ID");
  const keySecret = readCredential("RAZORPAY_KEY_SECRET");

  if (!keyId || !keySecret || getRazorpayCredentialsError()) return null;
  return { keyId, keySecret };
}

export function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string,
) {
  if (!/^[a-fA-F0-9]{64}$/.test(signature)) return false;

  const expected = createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`, "utf8")
    .digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(expected, received);
}

export function isRazorpayAuthenticationError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    Number(error.statusCode) === 401
  );
}
