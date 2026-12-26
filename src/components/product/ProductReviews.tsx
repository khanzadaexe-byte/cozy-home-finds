import { useEffect, useState } from "react";
import type { FormEvent } from "react";

const API = "https://cozy-home-reviews-api.khanempire0-7.workers.dev";

type ReviewMedia = {
  id: string;
  type: "image" | "video";
  url: string;
};

type Review = {
  id: string;
  customerName: string;
  rating: number;
  message: string;
  createdAt: string;
  media: ReviewMedia[];
};

type ReviewsResponse = {
  averageRating: number;
  totalReviews: number;
  reviews: Review[];
};

export function ProductReviews({ productId }: { productId: string }) {
  const [data, setData] = useState<ReviewsResponse>({
    averageRating: 0,
    totalReviews: 0,
    reviews: [],
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      setLoading(true);

      try {
        const response = await fetch(
          `${API}/reviews?productId=${encodeURIComponent(productId)}`,
        );

        if (!response.ok) {
          throw new Error("Could not load reviews.");
        }

        const result = (await response.json()) as ReviewsResponse;

        if (active) {
          setData(result);
        }
      } catch {
        if (active) {
          setError("Reviews could not be loaded. Please try again later.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadReviews();

    return () => {
      active = false;
    };
  }, [productId]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    setError("");
    setSuccess("");

    const formData = new FormData(form);
    formData.set("productId", productId);
    formData.set("rating", String(rating));

    const files = formData.getAll("media").filter(
      (item) => item instanceof File && item.size > 0,
    );

    if (files.length > 4) {
      setError("You can upload a maximum of 4 photos/videos.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API}/reviews`, {
        method: "POST",
        body: formData,
      });

      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(result.error || "Review submission failed.");
      }

      try {
        const refreshed = await fetch(
          `${API}/reviews?productId=${encodeURIComponent(productId)}`,
        );
        if (refreshed.ok) {
          const updated = (await refreshed.json()) as ReviewsResponse;
          setData(updated);
        }
      } catch {
        // Review submission succeeded; keep the success message.
      }

      form.reset();
      setRating(5);
      setMessage("");
      setSuccess(
        "Thank you! Your review is now published.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="reviews-heading"
      className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8"
    >
      <div className="border-t border-beige/70 pt-10">
        <h2
          id="reviews-heading"
          className="font-display text-3xl text-cocoa"
        >
          Customer Reviews
        </h2>

        <div className="mt-4 rounded-2xl bg-white p-5 ring-1 ring-beige/60">
          <p className="text-3xl font-semibold text-cocoa">
            {data.averageRating.toFixed(1)} / 5
          </p>
          <p className="mt-1 text-amber-500" aria-label={`${data.averageRating} out of 5 stars`}>
            {"★".repeat(Math.round(data.averageRating))}
            {"☆".repeat(5 - Math.round(data.averageRating))}
          </p>
          <p className="mt-1 text-sm text-cocoa/65">
            Based on {data.totalReviews} customer reviews
          </p>
        </div>

        <div className="mt-8">
          <h3 className="font-display text-2xl text-cocoa">
            Write a Review
          </h3>

          <form
            onSubmit={submitReview}
            className="mt-4 grid max-w-2xl gap-4 rounded-2xl bg-white p-5 ring-1 ring-beige/60"
          >
            <label className="grid gap-2 text-sm font-medium text-cocoa">
              Your name
              <input
                name="customerName"
                type="text"
                required
                minLength={2}
                maxLength={60}
                placeholder="Enter your name"
                className="rounded-xl border border-beige bg-white px-4 py-3 outline-none focus:border-cocoa"
              />
            </label>

            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium text-cocoa">
                Your rating
              </legend>

              <div className="flex gap-2">
                {Array.from({ length: 5 }, (_, index) => {
                  const value = index + 1;

                  return (
                    <button
                      key={value}
                      type="button"
                      aria-label={`${value} stars`}
                      aria-pressed={rating === value}
                      onClick={() => setRating(value)}
                      className={`text-3xl ${
                        value <= rating
                          ? "text-amber-500"
                          : "text-gray-300"
                      }`}
                    >
                      ★
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <label className="grid gap-2 text-sm font-medium text-cocoa">
              Your review
              <textarea
                name="reviewMessage"
                required
                minLength={5}
                maxLength={1500}
                rows={5}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Share your experience..."
                className="resize-y rounded-xl border border-beige bg-white px-4 py-3 outline-none focus:border-cocoa"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-cocoa">
              Add photos or videos (optional)
              <input
                type="file"
                name="media"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                className="w-full rounded-xl border border-beige p-3 text-sm"
              />
              <span className="text-xs font-normal text-cocoa/60">
                Maximum 4 files. Images up to 5 MB and videos up to 25 MB each.
              </span>
            </label>

            {error ? (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            ) : null}

            {success ? (
              <p role="status" className="text-sm text-green-700">
                {success}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>

            <p className="text-xs text-cocoa/60">
              Your review will appear on the website immediately after submission.
            </p>
          </form>
        </div>

        <div className="mt-10">
          <h3 className="font-display text-2xl text-cocoa">
            Latest Reviews
          </h3>

          {loading ? (
            <p className="mt-4 text-sm text-cocoa/60">
              Loading reviews...
            </p>
          ) : data.reviews.length === 0 ? (
            <p className="mt-4 text-sm text-cocoa/60">
              No reviews yet. Be the first to share your experience!
            </p>
          ) : (
            <div className="mt-5 grid gap-4">
              {data.reviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl bg-white p-5 ring-1 ring-beige/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold text-cocoa">
                      {review.customerName}
                    </h4>
                    <time className="text-xs text-cocoa/55">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </time>
                  </div>

                  <p className="mt-2 text-amber-500">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </p>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-cocoa/80">
                    {review.message}
                  </p>

                  {review.media.length > 0 ? (
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {review.media.map((item) =>
                        item.type === "image" ? (
                          <img
                            key={item.id}
                            src={item.url}
                            alt="Customer review"
                            loading="lazy"
                            className="aspect-square w-full rounded-xl object-cover"
                          />
                        ) : (
                          <video
                            key={item.id}
                            src={item.url}
                            controls
                            preload="metadata"
                            className="aspect-square w-full rounded-xl bg-black object-contain"
                          />
                        ),
                      )}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
