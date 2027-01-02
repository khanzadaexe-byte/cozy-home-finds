import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "./request.server";
import {
  clearOwnerSession,
  createOwnerSession,
  isStoreOwner,
} from "./admin-auth.server";

export const loginOwner = createServerFn({ method: "POST" })
  .validator((input: { password: string }) => input)
  .handler(async ({ data }) => {
    if (getRequestHeader("origin") !== "https://cozy-home-finds.whop.site") {
      throw new Error("Invalid request origin");
    }

    if (
      typeof data.password !== "string" ||
      data.password.length < 1 ||
      data.password.length > 500
    ) {
      throw new Error("Invalid password");
    }

    const success = await createOwnerSession(data.password);

    if (!success) {
      throw new Error("Incorrect owner password");
    }

    return { success: true };
  });

export const logoutOwner = createServerFn({ method: "POST" })
  .handler(async () => {
    clearOwnerSession();
    return { success: true };
  });

export const checkOwnerSession = createServerFn({ method: "GET" })
  .handler(async () => ({
    authenticated: await isStoreOwner(),
  }));
