import type { NextRequest } from "next/server";

export function isSameWebOriginRequest(request: NextRequest) {
  const originHeader = request.headers.get("origin");
  if (!originHeader) return true;

  try {
    const requestOrigin = new URL(originHeader);
    if (
      process.env.NODE_ENV !== "production" &&
      ["localhost", "127.0.0.1"].includes(requestOrigin.hostname)
    ) {
      return true;
    }

    const configuredOrigin =
      process.env.NEXT_PUBLIC_WEB_URL ?? request.nextUrl.origin;
    return requestOrigin.origin === new URL(configuredOrigin).origin;
  } catch {
    return false;
  }
}
