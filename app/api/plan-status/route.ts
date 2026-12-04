import { NextRequest, NextResponse } from "next/server";
import { ANON_ID_COOKIE, getOrCreateUsage } from "@/lib/anonymous";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const userId = request.cookies.get(ANON_ID_COOKIE)?.value;
  if (!userId) {
    return NextResponse.json({ plan: "FREE", expiresAt: null });
  }

  const usage = await getOrCreateUsage(userId);
  return NextResponse.json({
    plan: usage.isPremium ? "PRO" : "FREE",
    expiresAt: usage.premiumExpiresAt?.toISOString() ?? null,
  });
}
