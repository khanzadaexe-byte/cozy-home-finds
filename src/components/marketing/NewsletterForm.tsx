import { useState } from "react";
import { subscribeToNewsletter } from "../../lib/newsletter.functions";

declare global {
  interface Window {
    whop?: { track: (event: string, data?: Record<string, unknown>) => void };
  }
}

export function NewsletterForm({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  if (done) {
    return (
      <p
        role="status"
        className={`rounded-2xl px-5 py-4 text-sm font-medium ${
          tone === "dark" ? "bg-cream/10 text-cream" : "bg-white text-cocoa"
        }`}
      >
        Thank you for joining! Cozy ideas and new finds are headed your way.
      </p>
    );
  }

  return (
    <form
      className="flex w-full flex-col gap-3 sm:flex-row"
      onSubmit={async (event) => {
        event.preventDefault();

        const value = email.trim();
        if (!value || sending) return;

        setSending(true);
        setError("");

        try {
          await subscribeToNewsletter({ data: { email: value } });
          window.whop?.track("subscribe", { email: value });
          setDone(true);
        } catch {
          setError("We couldn't subscribe you right now. Please try again.");
        } finally {
          setSending(false);
        }
      }}
    >
      <label htmlFor={`newsletter-${tone}`} className="sr-only">
        Email address
      </label>
      <input
        id={`newsletter-${tone}`}
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Your email address"
        className="field flex-1 rounded-full"
      />
      <button type="submit" disabled={sending} className="btn-blush shrink-0 disabled:opacity-60">
        {sending ? "Joining..." : "Subscribe"}
      </button>
      {error && (
        <p role="alert" className={`text-sm ${tone === "dark" ? "text-cream" : "text-cocoa"}`}>
          {error}
        </p>
      )}
    </form>
  );
}
