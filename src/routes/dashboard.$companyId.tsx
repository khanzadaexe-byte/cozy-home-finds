import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  loadPendingReviews,
  moderateReview,
} from "../lib/admin-reviews.functions";
import { checkOwnerSession, logoutOwner } from "../lib/owner-login.functions";

type ReviewMedia = {
  id: string;
  type: "image" | "video";
};

type AdminReview = {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  message: string;
  createdAt: string;
  media?: ReviewMedia[];
};

export const Route = createFileRoute("/dashboard/$companyId")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { companyId } = Route.useParams();
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function refreshReviews() {
    setLoading(true);
    setError("");

    try {
      const result = await loadPendingReviews();
      setReviews((result.reviews || []) as AdminReview[]);
    } catch {
      setError("Reviews load nahi ho sakin. Owner access check karein.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const status = await checkOwnerSession();
        if (!active) return;
        if (!status.authenticated) {
          window.location.replace(`/admin-login/${encodeURIComponent(companyId)}`);
          return;
        }
        await refreshReviews();
      } catch {
        if (active) window.location.replace(`/admin-login/${encodeURIComponent(companyId)}`);
      }
    })();
    return () => { active = false; };
  }, [companyId]);

  async function handleModeration(
    reviewId: string,
    action: "approve" | "reject",
  ) {
    setBusyId(reviewId);
    setError("");

    try {
      await moderateReview({
        data: { reviewId, action },
      });

      setReviews((current) =>
        current.filter((review) => review.id !== reviewId),
      );
    } catch {
      setError("Action complete nahi hui. Dobara try karein.");
    } finally {
      setBusyId("");
    }
  }

  async function handleLogout() {
    await logoutOwner();
    window.location.href = `/admin-login/${encodeURIComponent(companyId)}`;
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Reviews Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">
              Cozy Home Finds · Pending customer reviews
            </p>
          </div>

          <a
            href={`/pinterest/${encodeURIComponent(companyId)}`}
            className="rounded-lg bg-[#A96F78] px-4 py-2 text-sm font-semibold text-white"
          >
            Pinterest Studio
          </a>
          <button
            onClick={() => void handleLogout()}
            className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700"
          >
            Logout
          </button>
          <button
            onClick={() => void refreshReviews()}
            disabled={loading}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-gray-500">
            Reviews load ho rahi hain...
          </p>
        ) : reviews.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
            <h2 className="font-semibold">No pending reviews</h2>
            <p className="mt-2 text-sm text-gray-500">
              Naye customer reviews yahan show honge.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">
                      {review.customerName}
                    </h2>
                    <p className="mt-1 text-sm text-amber-500">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </p>
                  </div>

                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-700">
                    Pending
                  </span>
                </div>

                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                  {review.message}
                </p>

                <p className="mt-3 text-xs text-gray-400">
                  Product ID: {review.productId}
                </p>

                {review.media && review.media.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {review.media.map((item) => (
                      <div key={item.id}>
                        {item.type === "video" ? (
                          <video
                            controls
                            preload="metadata"
                            className="max-h-64 max-w-full rounded-lg"
                            src={`/api/admin-media/${encodeURIComponent(item.id)}`}
                          />
                        ) : (
                          <img
                            loading="lazy"
                            alt="Customer review attachment"
                            className="max-h-64 max-w-full rounded-lg object-contain"
                            src={`/api/admin-media/${encodeURIComponent(item.id)}`}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    onClick={() =>
                      void handleModeration(review.id, "approve")
                    }
                    disabled={busyId === review.id}
                    className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {busyId === review.id ? "Please wait..." : "Approve"}
                  </button>

                  <button
                    onClick={() =>
                      void handleModeration(review.id, "reject")
                    }
                    disabled={busyId === review.id}
                    className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
