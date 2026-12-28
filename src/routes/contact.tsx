import { createFileRoute, Link } from "@tanstack/react-router";
import { page } from "@whop/cli/pages";
import { useState } from "react";
import { BRAND } from "../lib/brand";
import { sendContactMessage } from "../lib/contact.functions";

export const Route = createFileRoute("/contact")({
  staticData: page("pg_22f8a70fa18c"),
  head: () => ({
    meta: [
      { title: `Contact Us | ${BRAND.name}` },
      {
        name: "description",
        content: "Questions about an order or a product? Reach Cozy Home Finds through our contact form.",
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="eyebrow">Contact us</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-cocoa sm:text-5xl">
            We'd love to hear from you
          </h1>
          <p className="mt-5 text-base leading-relaxed text-cocoa/75">
            Have a question about a product, your order or delivery? Reach us through the form and our team will reply by email as soon as possible, usually within 1–2 business days.
          </p>

          <div className="mt-8 space-y-4 rounded-[2rem] bg-blush-light/50 p-6">
            <div>
              <p className="font-display text-lg text-cocoa">Order questions</p>
              <p className="text-sm text-cocoa/70">
                Include the email you used at checkout so we can find your order quickly.
              </p>
            </div>
            <div>
              <p className="font-display text-lg text-cocoa">Delivery</p>
              <p className="text-sm text-cocoa/70">{BRAND.delivery}.</p>
            </div>
            <div>
              <p className="font-display text-lg text-cocoa">Helpful pages</p>
              <p className="text-sm text-cocoa/70">
                <Link to="/policies/$slug" params={{ slug: "shipping-policy" }} className="underline underline-offset-2">
                  Shipping & Delivery
                </Link>
                {" "}·{" "}
                <Link to="/policies/$slug" params={{ slug: "refund-policy" }} className="underline underline-offset-2">
                  Returns & Refunds
                </Link>
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] bg-white p-6 shadow-soft ring-1 ring-beige/60 sm:p-10">
          {sent ? (
            <div role="status" className="py-10 text-center">
              <p className="font-display text-3xl text-cocoa">Thank you!</p>
              <p className="mt-3 text-cocoa/70">
                Your message has been sent successfully. We'll reply to {email} as soon as we can.
              </p>
            </div>
          ) : (
            <form
              className="grid gap-5"
              onSubmit={async (event) => {
                event.preventDefault();
                if (sending) return;

                setSending(true);
                setError("");

                try {
                  await sendContactMessage({
                    data: { name, email, message },
                  });

                  window.whop?.track("contact", { email: email.trim() });
                  setSent(true);
                } catch {
                  setError("Your message could not be sent. Please check your connection and try again.");
                } finally {
                  setSending(false);
                }
              }}
            >
              <div className="grid gap-2">
                <label htmlFor="contact-name" className="text-sm font-medium text-cocoa">
                  Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="field"
                  placeholder="Your name"
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="contact-email" className="text-sm font-medium text-cocoa">
                  Email <span className="text-blush-deep">*</span>
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field"
                  placeholder="you@example.com"
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="contact-message" className="text-sm font-medium text-cocoa">
                  Message <span className="text-blush-deep">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  rows={6}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="field resize-y"
                  placeholder="How can we help?"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className="btn-primary w-full sm:w-auto sm:justify-self-start disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? "Sending..." : "Send message"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
