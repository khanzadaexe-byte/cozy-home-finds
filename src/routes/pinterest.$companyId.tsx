import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { scanPinterestProducts } from "../lib/pinterest.functions";
import { checkOwnerSession, logoutOwner } from "../lib/owner-login.functions";
import {
  loadPinterestAutomation,
  syncPinterestQueue,
  savePinterestSettings,
} from "../lib/pinterest-automation.functions";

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

type QueuePin = {
  id: string;
  product_id: string | null;
  title: string;
  description: string;
  image_url: string | null;
  product_url: string;
  status: string;
  scheduled_at: string | null;
  created_at: string;
  error_message: string | null;
};

type HistoryItem = {
  id: number;
  pin_id: string;
  action: string;
  status: string;
  message: string | null;
  created_at: string;
};

const STORAGE_KEY = "cozy-home-pinterest-drafts-v1";

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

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

function makeDraft(product: StoreProduct, previous?: PinDraft): PinDraft {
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
  const [queue, setQueue] = useState<QueuePin[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [queueLoading, setQueueLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [scannedAt, setScannedAt] = useState("");
  const [automationEnabled, setAutomationEnabled] = useState(false);
  const [intervalMinutes, setIntervalMinutes] = useState(60);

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

  async function refreshAutomation() {
    setQueueLoading(true);
    setError("");

    try {
      const result = await loadPinterestAutomation();
      const data = asRecord(result);
      const settingsResponse = asRecord(data.settings);
      const settings = asRecord(settingsResponse.settings);
      const pinsResponse = asRecord(data.pins);
      const historyResponse = asRecord(data.history);

      setAutomationEnabled(settings.automation_enabled === 1);
      setIntervalMinutes(Number(settings.interval_minutes) || 60);
      setQueue(asArray(pinsResponse.pins) as QueuePin[]);
      setHistory(asArray(historyResponse.history) as HistoryItem[]);

      if (typeof settings.last_scan_at === "string") {
        setScannedAt(settings.last_scan_at);
      }
    } catch {
      setError("Cloudflare queue load nahi hui. Worker configuration check karein.");
    } finally {
      setQueueLoading(false);
    }
  }

  useEffect(() => {
    void refreshAutomation();
  }, []);

  async function scanProducts() {
    setLoading(true);
    setError("");
    setNotice("");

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

      const syncResult = await syncPinterestQueue({
        data: {
          products: found.map((product) => ({
            id: product.id,
            title: product.title,
            headline: product.headline,
            description: product.description,
            url: product.url,
            image: product.image,
            gallery: product.gallery,
            category: product.category,
            subcategory: product.subcategory,
            labels: product.labels,
          })),
        },
      });

      const syncData = asRecord(syncResult);
      const synced = Number(syncData.synced) || 0;
      const skipped = Number(syncData.skipped) || 0;

      setNotice(
        `Store scan complete. ${found.length} products scanned, ${synced} queue records synced, ${skipped} skipped.`,
      );

      await refreshAutomation();
    } catch {
      setError(
        "Products scan ya queue sync fail hui. Owner access aur Worker configuration check karein.",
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

  async function updateSettings(enabled: boolean) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await savePinterestSettings({
        data: {
          enabled,
          interval_minutes: intervalMinutes,
        },
      });

      const response = asRecord(result);
      const settingsResponse = asRecord(response.settings);
      const settings = asRecord(settingsResponse.settings);

      setAutomationEnabled(settings.automation_enabled === 1);
      setIntervalMinutes(Number(settings.interval_minutes) || intervalMinutes);

      setNotice(
        enabled
          ? "Automation enabled. Queue scheduler active hai; Pinterest publishing abhi OAuth approval ka wait kar rahi hai."
          : "Automation paused. Existing queue محفوظ hai.",
      );

      await refreshAutomation();
    } catch {
      setError("Settings save nahi hui. Worker connection check karein.");
    } finally {
      setSaving(false);
    }
  }

  const selectedCount = drafts.filter((draft) => draft.selected).length;
  const statusCount = (status: string) =>
    queue.filter((pin) => pin.status === status).length;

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
            Scan store products, prepare SEO-ready Pins and manage your permanent automation queue.
          </p>

          <button
            type="button"
            onClick={() => void scanProducts()}
            disabled={loading}
            className="mt-5 rounded-xl bg-[#A96F78] px-5 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
          >
            {loading ? "Scanning and syncing..." : "Scan Store & Sync Queue"}
          </button>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {notice && (
            <p className="mt-4 rounded-lg bg-[#F5EEE7] p-3 text-sm text-[#795A55]">
              {notice}
            </p>
          )}

          {scannedAt && (
            <p className="mt-3 text-xs text-[#8B786F]">
              Last scan: {new Date(scannedAt).toLocaleString()}
            </p>
          )}
        </header>

        <section className="mt-6 rounded-2xl border border-[#EBDDD2] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Automation Control</h2>
              <p className="mt-1 text-sm text-[#806D63]">
                Cloudflare scheduler control.
              </p>
            </div>

            <span
              className={`rounded-full px-4 py-2 text-xs font-bold ${
                automationEnabled
                  ? "bg-green-100 text-green-800"
                  : "bg-[#F4ECE4] text-[#806D63]"
              }`}
            >
              {automationEnabled ? "AUTOMATION ON" : "AUTOMATION OFF"}
            </span>
          </div>

          <label className="mt-5 block text-sm font-semibold">
            Publishing interval preference
          </label>

          <select
            value={String(intervalMinutes)}
            onChange={(event) => setIntervalMinutes(Number(event.target.value))}
            className="mt-2 w-full rounded-xl border border-[#EBDDD2] bg-[#FFFCF8] px-4 py-3 text-sm"
          >
            <option value="20">Every 20 minutes</option>
            <option value="30">Every 30 minutes</option>
            <option value="60">Every 1 hour</option>
            <option value="120">Every 2 hours</option>
            <option value="360">Every 6 hours</option>
            <option value="720">Every 12 hours</option>
            <option value="1440">Every 24 hours</option>
          </select>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => void updateSettings(true)}
              className="rounded-xl bg-[#A96F78] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Turn Automation ON"}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void updateSettings(false)}
              className="rounded-xl border border-[#EBDDD2] bg-white px-5 py-3 text-sm font-semibold text-[#966A70] disabled:opacity-50"
            >
              Turn Automation OFF
            </button>
          </div>

          <p className="mt-4 rounded-xl bg-[#FBF4EF] p-3 text-xs leading-5 text-[#806D63]">
            Important: Scheduler abhi queue check karta hai. Actual Pinterest publishing Trial Access approval aur OAuth connection ke baad enable hogi. Interval abhi saved preference hai, live publishing timer nahi.
          </p>
        </section>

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

        <section className="mt-8 rounded-2xl border border-[#EBDDD2] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Permanent Cloudflare Queue</h2>
              <p className="mt-1 text-sm text-[#806D63]">
                Queue data is stored remotely, not only in this browser.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void refreshAutomation()}
              disabled={queueLoading}
              className="rounded-lg border border-[#EBDDD2] px-4 py-2 text-sm font-medium text-[#966A70] disabled:opacity-50"
            >
              {queueLoading ? "Refreshing..." : "Refresh Queue"}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ["Total queue", queue.length],
              ["Needs image", statusCount("needs_image")],
              ["Needs board mapping", statusCount("needs_board_mapping")],
              ["Pending", statusCount("pending")],
              ["Published", statusCount("published")],
              ["Failed", statusCount("failed")],
            ].map(([label, count]) => (
              <div key={String(label)} className="rounded-xl bg-[#FBF4EF] p-3">
                <p className="text-xs text-[#806D63]">{label}</p>
                <p className="mt-1 text-xl font-semibold">{count}</p>
              </div>
            ))}
          </div>

          {queue.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-[#D9C7BC] p-6 text-center text-sm text-[#806D63]">
              Queue empty hai. Store scan karke products sync karein.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {queue.map((pin) => (
                <article
                  key={pin.id}
                  className="flex gap-3 rounded-xl border border-[#EBDDD2] p-3"
                >
                  {pin.image_url ? (
                    <img
                      src={pin.image_url}
                      alt={pin.title}
                      className="h-20 w-20 shrink-0 rounded-lg bg-[#F4ECE4] object-contain"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-[#F4ECE4] text-xs text-[#8B786F]">
                      No image
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold">{pin.title}</h3>
                    <p className="mt-1 break-all text-xs text-[#8B786F]">
                      {pin.product_url}
                    </p>
                    <span className="mt-2 inline-block rounded-full bg-[#F8EEE9] px-3 py-1 text-xs font-semibold text-[#795A55]">
                      {readable(pin.status)}
                    </span>
                    {pin.error_message && (
                      <p className="mt-2 text-xs text-red-700">
                        {pin.error_message}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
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
                        className="aspect-square w-full bg-[#F4ECE4] object-contain"
                      />
                    ) : (
                      <div className="flex aspect-square items-center justify-center bg-[#F4ECE4] text-sm text-[#8B786F]">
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

        <section className="mt-8 rounded-2xl border border-[#EBDDD2] bg-white p-5">
          <h2 className="text-xl font-semibold">Publishing History</h2>
          <p className="mt-1 text-sm text-[#806D63]">
            Recent queue and automation activity.
          </p>

          {history.length === 0 ? (
            <p className="mt-4 text-sm text-[#8B786F]">
              No history records yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#FBF4EF] p-3"
                >
                  <p className="text-sm font-semibold">
                    {readable(item.action)} — {readable(item.status)}
                  </p>
                  {item.message && (
                    <p className="mt-1 text-xs text-[#806D63]">
                      {item.message}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[#8B786F]">
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="mt-8 rounded-xl border border-[#EBDDD2] bg-white p-4 text-xs leading-5 text-[#806D63]">
          Product drafts are saved in this browser. Permanent queue and settings are stored in Cloudflare D1. Actual Pinterest publishing is not enabled until Developer Trial Access approval and OAuth connection. Existing products requiring Board mapping or images will remain in their respective queue statuses.
        </p>
      </div>
    </main>
  );
}
