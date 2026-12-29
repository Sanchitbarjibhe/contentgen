import "server-only";

export function isLiveOneRupeeTestEnabled() {
  return process.env.ALLOW_LIVE_ONE_RUPEE_TEST?.trim().toLowerCase() === "true";
}
