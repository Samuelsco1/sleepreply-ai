import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow installation pages and installation APIs.
  if (
    pathname.startsWith("/setup") ||
    pathname.startsWith("/api/installation")
  ) {
    return NextResponse.next();
  }

  // Allow login, signup, password recovery and authentication APIs.
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/branding")
  ) {
    return NextResponse.next();
  }

  // Middleware does not read Supabase installation configuration.
  // Server-side page guards and API guards must verify installation.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|uploads|.*\\.).*)",
  ],
};