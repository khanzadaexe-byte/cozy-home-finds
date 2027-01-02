import { createRemoteJWKSet, jwtVerify } from "jose";
import { getCookie, getRequestHeader, setCookie } from "./request.server";

const APP_ID = "app_ipoQ5jCldVlJxu";
const OWNER_USER_ID = "user_JzwKgkw3kRQq0";
const COOKIE_NAME = "cozy_owner_session";
const SESSION_SECONDS = 8 * 60 * 60;

const WHOP_JWKS = createRemoteJWKSet(
  new URL("https://api.whop.com/.well-known/jwks.json"),
);

function sessionKey(secret: string) {
  return new TextEncoder().encode(secret);
}

async function constantTimePasswordMatch(
  submitted: string,
  expected: string,
): Promise<boolean> {
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(submitted)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);

  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  let difference = 0;

  for (let i = 0; i < left.length; i++) {
    difference |= left[i] ^ right[i];
  }

  return difference === 0;
}

export async function createOwnerSession(password: string): Promise<boolean> {
  const secret = process.env.OWNER_LOGIN_SECRET;
  if (!secret || !password || password.length > 500) return false;

  if (!(await constantTimePasswordMatch(password, secret))) {
    return false;
  }

  const { SignJWT } = await import("jose");
  const token = await new SignJWT({ sub: OWNER_USER_ID })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("cozy-home-finds-owner")
    .setAudience(APP_ID)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(sessionKey(secret));

  setCookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });

  return true;
}

export function clearOwnerSession(): void {
  setCookie(COOKIE_NAME, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

async function isWhopOwner(): Promise<boolean> {
  const token = getRequestHeader("x-whop-user-token");
  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, WHOP_JWKS, {
      algorithms: ["ES256"],
      issuer: "urn:whopcom:exp-proxy",
      audience: APP_ID,
    });

    return payload.sub === OWNER_USER_ID;
  } catch {
    return false;
  }
}

async function isSessionOwner(): Promise<boolean> {
  const token = getCookie(COOKIE_NAME);
  const secret = process.env.OWNER_LOGIN_SECRET;

  if (!token || !secret) return false;

  try {
    const { payload } = await jwtVerify(token, sessionKey(secret), {
      algorithms: ["HS256"],
      issuer: "cozy-home-finds-owner",
      audience: APP_ID,
    });

    return payload.sub === OWNER_USER_ID;
  } catch {
    return false;
  }
}

export async function isStoreOwner(): Promise<boolean> {
  if (await isWhopOwner()) return true;
  return isSessionOwner();
}
