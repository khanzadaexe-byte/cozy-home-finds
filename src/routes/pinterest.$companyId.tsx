import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { scanPinterestProducts } from "../lib/pinterest.functions";
import { checkOwnerSession, logoutOwner } from "../lib/owner-login.functions";

export const Route = createFileRoute("/pinterest/$companyId")({
  component: PinterestStudio,
});

type StoreProduct = {
  id: string;
  title: string;
  headline: string | null;
  description: string | null;
  slug: string;
  url: string;
  image: string | null;
  gallery: string[];
  category: string | null;
  subcategory: string | null;
  labels: string[];
};

type PinDraft = {
  productId: string;
  title: string;
  description: string;
  keywords: string[];
  url: string;
  image: string | null;
  selected: boolean;
  generatedAt: string;
};

const STORAGE_KEY = "cozy-home-pinterest-drafts-v1";

function readable(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function uniqueKeywords(values: string[]): string[] {
  return [...new Set(
    values
      .map((value) => readable(value))
      .filter((value) => value.length > 1),
  )].slice(0, 8);
}

function makeDraft(
  product: StoreProduct,
  previous?: PinDraft,
): PinDraft {
  const name = readable(product.title) || "Cozy Home Find";
  const category = readable(product.category);
  const subcategory = readable(product.subcategory);
  const detail = readable(product.headline) || readable(product.description);

  const title = `${name} | Cozy Home Finds`.slice(0, 100);

  const descriptionParts = [
    `${name} is a lovely way to bring comfort, style and a cozy touch to your home.`,
    detail ? detail.slice(0, 350) : "",
    category ? `Explore more ${category.toLowerCase()} inspiration at Cozy Home Finds.` : "",
    "Discover your next cozy find today!",
    "#CozyHomeFinds #BeTidyAndCozy",
  ].filter(Boolean);

  return {
    productId: product.id,
    title,
    description: descriptionParts.join(" ").slice(0, 800),
    keywords: uniqueKeywords([
      name,
      category,
      subcategory,
      ...product.labels,
      "Cozy Home",
      "Home Inspiration",
      "Home Decor",
    ]),
    url: product.url,
    image: product.image,
    selected: previous?.selected ?? false,
    generatedAt: new Date().toISOString(),
  };
}

function PinterestStudio() {
  const { companyId } = Route.useParams();

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [drafts, setDrafts] = useState<PinDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [scannedAt, setScannedAt] = useState("");

  useEffect(() => {
    let active = true;

    void checkOwnerSession()
      .then((status) => {
        if (active && !status.authenticated) {
          window.location.replace(
            `/admin-login/${encodeURIComponent(companyId)}`,
          );
        }
      })
      .catch(() => {
        if (active) {
          window.location.replace(
            `/admin-login/${encodeURIComponent(companyId)}`,
          );
        }
      });

    return () => {
      active = false;
    };
  }, [companyId]);

  async function handleLogout() {
    await logoutOwner();
    window.location.href = `/admin-login/${encodeURIComponent(companyId)}`;
  }

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PinDraft[];
        if (Array.isArray(parsed)) setDrafts(parsed);
      }
    } catch {
      setError("Saved drafts read nahi ho sake. Browser storage check karein.");
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
    } catch {
      setError("Drafts save nahi ho sake. Browser storage full ho sakti hai.");
    }
  }, [drafts, ready]);

  async function scanProducts() {
    setLoading(true);
    setError("");

    try {
      const result = await scanPinterestProducts();
      const found = result.products as StoreProduct[];

      setProducts(found);
      setScannedAt(result.scannedAt);

      setDrafts((current) => {
        const oldDrafts = new Map(
          current.map((draft) => [draft.productId, draft]),
        );

        return found.map((product) =>
          makeDraft(product, oldDrafts.get(product.id)),
        );
      });
    } catch {
      setError(
        "Products scan nahi ho sake. Owner access aur Whop server configuration check karein.",
      );
    } finally {
      setLoading(false);
    }
  }

  function toggleDraft(productId: string) {
    setDrafts((current) =>
      current.map((draft) =>
        draft.productId === productId
          ? { ...draft, selected: !draft.selected }
          : draft,
      ),
    );
  }

  const selectedCount = drafts.filter((draft) => draft.selected).length;

  return (
    <main className="min-h-screen bg-[#FFF9EF] px-4 py-8 text-[#49352D]">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href={`/dashboard/${encodeURIComponent(companyId)}`}
            className="text-sm font-medium text-[#966A70] underline"
          >
            ← Back to Reviews Dashboard
          </a>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="rounded-lg border border-[#EBDDD2] bg-white px-4 py-2 text-sm font-medium text-[#966A70]"
          >
            Logout
          </button>
        </div>

        <header className="mt-6 rounded-2xl border border-[#EBDDD2] bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B47D83]">
            Cozy Home Finds
          </p>
          <h1 className="mt-2 text-3xl font-semibold">
            Pinterest Studio
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#806D63]">
            Scan your store products and prepare Pinterest-ready Pin drafts.
            Review each Pin before selecting it for future publishing.
          </p>

          <button
            type="button"
            onClick={() => void scanProducts()}
            disabled={loading}
            className="mt-5 rounded-xl bg-[#A96F78] px-5 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
          >
            {loading ? "Scanning products..." : "Scan Store Products"}
          </button>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {scannedAt && (
            <p className="mt-3 text-xs text-[#8B786F]">
              Last scan: {new Date(scannedAt).toLocaleString()}
            </p>
          )}
        </header>

        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#EBDDD2] bg-white p-4">
            <p className="text-xs text-[#8B786F]">Products scanned</p>
            <p className="mt-1 text-2xl font-semibold">{products.length}</p>
          </div>
          <div className="rounded-xl border border-[#EBDDD2] bg-white p-4">
            <p className="text-xs text-[#8B786F]">Pin drafts</p>
            <p className="mt-1 text-2xl font-semibold">{drafts.length}</p>
          </div>
          <div className="col-span-2 rounded-xl border border-[#EBDDD2] bg-white p-4 sm:col-span-1">
            <p className="text-xs text-[#8B786F]">Selected Pins</p>
            <p className="mt-1 text-2xl font-semibold">{selectedCount}</p>
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="text-xl font-semibold">Your Pin Drafts</h2>
            <p className="mt-1 text-sm text-[#806D63]">
              Select each Pin individually after reviewing its content.
            </p>
          </div>

          {drafts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D9C7BC] bg-white p-8 text-center">
              <h3 className="font-semibold">No Pin drafts yet</h3>
              <p className="mt-2 text-sm text-[#806D63]">
                Scan your store products to generate your first drafts.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {drafts.map((draft) => {
                const product = products.find(
                  (item) => item.id === draft.productId,
                );

                return (
                  <article
                    key={draft.productId}
                    className="overflow-hidden rounded-2xl border border-[#EBDDD2] bg-white shadow-sm"
                  >
                    {draft.image ? (
                      <img
                        src={draft.image}
                        alt={product?.title ?? draft.title}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center bg-[#F4ECE4] text-sm text-[#8B786F]">
                        Product image unavailable
                      </div>
                    )}

                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#B47D83]">
                        Pinterest Pin Draft
                      </p>
                      <h3 className="mt-2 font-semibold">{draft.title}</h3>

                      <p className="mt-3 text-sm leading-6 text-[#806D63]">
                        {draft.description}
                      </p>

                      <p className="mt-3 text-xs font-semibold text-[#8B786F]">
                        Keywords
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {draft.keywords.map((keyword) => (
                          <span
                            key={keyword}
                            className="rounded-full bg-[#F8EEE9] px-3 py-1 text-xs text-[#795A55]"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>

                      <a
                        href={draft.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-block text-sm font-medium text-[#966A70] underline"
                      >
                        Open product page
                      </a>

                      <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl bg-[#FBF4EF] p-3 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={draft.selected}
                          onChange={() => toggleDraft(draft.productId)}
                          className="h-5 w-5 accent-[#A96F78]"
                        />
                        Select this Pin for publishing
                      </label>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <p className="mt-8 rounded-xl border border-[#EBDDD2] bg-white p-4 text-xs leading-5 text-[#806D63]">
          Drafts are saved in this browser on this device. Current text
          generation uses free templates and product information; it does not
          call a paid AI API. Pinterest publishing and scheduling are not
          enabled yet. Each Pin will require your individual approval.
        </p>
      </div>
    </main>
  );
}
