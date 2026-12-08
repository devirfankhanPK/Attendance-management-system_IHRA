
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./lib/auth/jwt";

const PUBLIC_PATHS = [
  "/login",
  "/api/auth/login",
  "/api/auth/logout",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get(SESSION_COOKIE)?.value;

  let session = null;

  console.log("\n========== AUTH DEBUG ==========");
  console.log("Request URL:", request.url);
  console.log("Path:", pathname);
  console.log("Cookie exists:", !!token);
  console.log("SESSION_SECRET exists:", !!process.env.SESSION_SECRET);

  if (token) {
    try {
      session = await verifySessionToken(token);
      console.log("JWT verification result:", session ? "VALID" : "INVALID");
    } catch (error) {
      console.error("JWT verification error:", error);
    }
  }

  console.log("Session:", session ? "FOUND" : "NOT FOUND");
  console.log("================================\n");

  // Handle expired login
  if (
    pathname === "/login" &&
    request.nextUrl.searchParams.has("expired")
  ) {
    const response = NextResponse.next();
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  // Protect private routes
  if (!session && !PUBLIC_PATHS.includes(pathname)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    return NextResponse.redirect(
      new URL("/login", request.url)
    );
  }

  if (session && pathname === "/") {
    return NextResponse.redirect(
      new URL("/home", request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
