import "server-only";

export const RAZORPAY_MISSING_CREDENTIALS_MESSAGE =
  "Missing Razorpay server credentials. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.";

export function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

export function isRazorpayAuthenticationError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    Number(error.statusCode) === 401
  );
}
