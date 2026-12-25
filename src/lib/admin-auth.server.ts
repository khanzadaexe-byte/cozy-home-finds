import { createRemoteJWKSet, jwtVerify } from "jose";
import { getRequestHeader } from "./request.server";

const APP_ID = "app_ipoQ5jCldVlJxu";
const OWNER_USER_ID = "user_JzwKgkw3kRQq0";

const WHOP_JWKS = createRemoteJWKSet(
  new URL("https://api.whop.com/.well-known/jwks.json"),
);

export async function isStoreOwner(): Promise<boolean> {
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
