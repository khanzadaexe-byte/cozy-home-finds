import { createServerFn } from "@tanstack/react-start";
import { isStoreOwner } from "./admin-auth.server";

const API = "https://cozy-home-reviews-api.khanempire0-7.workers.dev";

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

async function adminRequest(path: string, method = "GET") {
  if (!(await isStoreOwner())) {
    throw new Error("Unauthorized");
  }

  const secret = process.env.ADMIN_SECRET;

  if (!secret) {
    throw new Error("Admin server configuration is missing");
  }

  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      "X-Admin-Secret": secret,
    },
    cache: "no-store",
  });

  const result = (await response.json()) as {
    success?: boolean;
    status?: string;
    reviews?: JsonValue[];
    error?: string;
  };

  if (!response.ok) {
    throw new Error(result.error || "Admin request failed");
  }

  return result;
}

export const loadPendingReviews = createServerFn({
  method: "GET",
}).handler(async () => {
  return adminRequest("/admin/reviews");
});

export const moderateReview = createServerFn({
  method: "POST",
})
  .validator(
    (input: {
      reviewId: string;
      action: "approve" | "reject";
    }) => input,
  )
  .handler(async ({ data }) => {
    if (
      !/^[a-f0-9-]{36}$/i.test(data.reviewId) ||
      !["approve", "reject"].includes(data.action)
    ) {
      throw new Error("Invalid moderation request");
    }

    return adminRequest(
      `/admin/reviews/${encodeURIComponent(data.reviewId)}/${data.action}`,
      "POST",
    );
  });
