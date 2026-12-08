import { NextResponse } from "next/server";
import { isLiveOneRupeeTestEnabled } from "@/lib/live-payment-test.server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    allowOneRupeeTest: isLiveOneRupeeTestEnabled(),
  });
}
