import "server-only";
import { readServerEnv } from "@/lib/server-env";

export function isLiveOneRupeeTestEnabled() {
  const vercelEnvironment = readServerEnv("VERCEL_ENV")?.toLowerCase();
  const isLocalDevelopment =
    readServerEnv("NODE_ENV")?.toLowerCase() === "development" &&
    (!vercelEnvironment || vercelEnvironment === "development");
  const isBetaPreview =
    vercelEnvironment === "preview" &&
    readServerEnv("VERCEL_GIT_COMMIT_REF")?.toLowerCase() === "beta";

  return (
    (isLocalDevelopment || isBetaPreview) &&
    readServerEnv("ALLOW_LIVE_ONE_RUPEE_TEST")?.toLowerCase() === "true"
  );
}
