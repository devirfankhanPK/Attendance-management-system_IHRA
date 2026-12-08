import { cookies, headers } from "next/headers";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  signSessionToken,
  verifySessionToken,
} from "./jwt";
function requestUsesHttps(requestHeaders: Headers): boolean {
  const override = process.env.COOKIE_SECURE;
  if (override === "true") return true;
  if (override === "false") return false;

  // Set by reverse proxies that terminate TLS.
  const forwardedProto = requestHeaders
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  if (forwardedProto) return forwardedProto === "https";

  // Browsers send Origin on the same-origin login POST (http:// or https://).
  const origin = requestHeaders.get("origin");
  if (origin) return origin.startsWith("https://");

  const referer = requestHeaders.get("referer");
  if (referer) return referer.startsWith("https://");

  // Last resort: only assume HTTPS in production when nothing indicates otherwise.
  return process.env.NODE_ENV === "production";
}

export async function createSession(userId: string) {
  const token = await signSessionToken(userId);
  const jar = await cookies();
  const requestHeaders = await headers();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: requestUsesHttps(requestHeaders),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function getSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return token ? verifySessionToken(token) : null;
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
