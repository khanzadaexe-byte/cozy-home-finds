import { createServerFn } from "@tanstack/react-start";
import { isStoreOwner } from "./admin-auth.server";
import { HIDDEN_PRODUCT_IDS } from "./brand";
import { listAllProducts, storefrontAccountId } from "../whop.server";

function metadataText(
  metadata: Record<string, unknown> | null | undefined,
  key: string,
): string | null {
  const value = metadata?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export const scanPinterestProducts = createServerFn({
  method: "GET",
}).handler(async () => {
  if (!(await isStoreOwner())) {
    throw new Error("Unauthorized");
  }

  const products = await listAllProducts(storefrontAccountId());

  return {
    scannedAt: new Date().toISOString(),
    products: products
      .filter((product) => !HIDDEN_PRODUCT_IDS.includes(product.id))
      .map((product) => {
        const metadata = product.metadata as
          | Record<string, unknown>
          | null
          | undefined;

        const gallery = (product.gallery_images ?? []).flatMap((item) =>
          item?.url ? [item.url] : [],
        );

        const sourceSlug = metadataText(metadata, "source_slug");

        return {
          id: product.id,
          title: product.title,
          headline: product.headline ?? null,
          description: product.description ?? null,
          slug: sourceSlug ?? product.id,
          url: `https://cozy-home-finds.whop.site/products/${encodeURIComponent(sourceSlug ?? product.id)}`,
          image: gallery[0] ?? null,
          gallery,
          category: metadataText(metadata, "category"),
          subcategory: metadataText(metadata, "subcategory"),
          labels: Array.isArray(product.labels)
            ? product.labels.filter(
                (label): label is string => typeof label === "string",
              )
            : [],
        };
      }),
  };
});
