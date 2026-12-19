import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const installationCompleted =
    request.cookies.get("installation_completed")?.value === "true";

  // Allow setup and installation API requests
  if (
    pathname.startsWith("/setup") ||
    pathname.startsWith("/api/installation")
  ) {
    if (installationCompleted && pathname === "/setup") {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
  }

  // Redirect to setup if installation is not completed
  if (!installationCompleted) {
    return NextResponse.redirect(new URL("/setup", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|uploads|.*\\.).*)",
  ],
};