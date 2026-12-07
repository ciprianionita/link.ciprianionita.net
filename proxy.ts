import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAllowedLogin } from "@/lib/auth-allow";

// Optimistic check only; pages and Server Actions re-verify via requireAdmin().
export default auth((req) => {
  if (!isAllowedLogin(req.auth?.user?.login, process.env.ADMIN_GITHUB_LOGIN)) {
    const url = new URL("/login", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
});

export const config = { matcher: ["/admin", "/admin/:path*"] };
