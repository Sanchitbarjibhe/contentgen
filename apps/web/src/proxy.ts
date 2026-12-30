import { NextRequest, NextResponse } from "next/server";

export default function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const normalizedPath = url.pathname.replace(/_/g, "-").toLowerCase();
  if (normalizedPath !== url.pathname) {
    url.pathname = normalizedPath;
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|api|[^?]*\\.[\\w]+$|_next/image).*)"],
};
