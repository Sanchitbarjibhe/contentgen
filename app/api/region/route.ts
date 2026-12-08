import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const country = (
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    ""
  ).toUpperCase();

  return NextResponse.json({
    country: /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
  });
}
