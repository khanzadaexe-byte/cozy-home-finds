import { createServerFn } from "@tanstack/react-start";
import { isStoreOwner } from "./admin-auth.server";

const API = process.env.PINTEREST_WORKER_URL;
const SECRET = process.env.PINTEREST_INTERNAL_SECRET;

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

type Product = {
  id: string;
  title: string;
  headline?: string | null;
  description?: string | null;
  url: string;
  image?: string | null;
  gallery?: string[];
  category?: string | null;
  subcategory?: string | null;
  labels?: string[];
};

async function workerRequest(
  path: string,
  method = "GET",
  body?: JsonValue,
): Promise<JsonValue> {
  if (!(await isStoreOwner())) {
    throw new Error("Unauthorized");
  }

  if (!API || !SECRET) {
    throw new Error("Pinterest Worker configuration missing");
  }

  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      "X-Internal-Secret": SECRET,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });

  const result = await response.json().catch(() => ({})) as JsonValue;

  if (!response.ok) {
    const error =
      result !== null &&
      typeof result === "object" &&
      !Array.isArray(result)
        ? result.error
        : null;

    throw new Error(
      typeof error === "string" ? error : "Pinterest Worker request failed",
    );
  }

  return result;
}

export const loadPinterestAutomation = createServerFn({
  method: "GET",
}).handler(async () => {
  const [settings, pins, history] = await Promise.all([
    workerRequest("/api/settings"),
    workerRequest("/api/pins?limit=100"),
    workerRequest("/api/history"),
  ]);

  return { settings, pins, history };
});

export const syncPinterestQueue = createServerFn({
  method: "POST",
})
.validator((input: { products: Product[] }) => {
  if (!Array.isArray(input.products) || input.products.length > 500) {
    throw new Error("Invalid product list");
  }

  for (const product of input.products) {
    if (
      !product ||
      typeof product.id !== "string" ||
      typeof product.title !== "string" ||
      typeof product.url !== "string" ||
      !product.url.startsWith(
        "https://cozy-home-finds.whop.site/products/",
      )
    ) {
      throw new Error("Invalid Pinterest product");
    }
  }

  return input;
})
.handler(async ({ data }) => {
  return workerRequest("/api/sync", "POST", {
    products: data.products,
  });
});

export const savePinterestSettings = createServerFn({
  method: "POST",
})
.validator((input: {
  enabled: boolean;
  interval_minutes: number;
}) => {
  if (
    typeof input.enabled !== "boolean" ||
    !Number.isInteger(input.interval_minutes) ||
    input.interval_minutes < 5 ||
    input.interval_minutes > 10080
  ) {
    throw new Error("Invalid Pinterest settings");
  }

  return input;
})
.handler(async ({ data }) => {
  return workerRequest("/api/settings", "POST", data);
});
