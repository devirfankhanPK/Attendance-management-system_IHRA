import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE = 60 * 60 * 8; // 8hrs

function getKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set (at least 32 characters)");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getKey());
}

export async function verifySessionToken(token: string) {
  try {
    const key = getKey();

    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });

    console.log("JWT VALID:", !!payload.sub);

    return payload.sub ? { userId: payload.sub } : null;

  } catch (error) {
    console.error("JWT VERIFICATION ERROR:", error);
    return null;
  }
}
