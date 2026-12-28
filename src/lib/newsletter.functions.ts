import { createServerFn } from "@tanstack/react-start";

type NewsletterInput = {
  email: string;
};

export const subscribeToNewsletter = createServerFn({ method: "POST" })
  .validator((input: NewsletterInput) => input)
  .handler(async ({ data }) => {
    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";

    if (
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error("Please enter a valid email address.");
    }

    const apiKey = process.env.BREVO_API_KEY;

    if (!apiKey) {
      throw new Error("Newsletter is temporarily unavailable.");
    }

    const response = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email,
        listIds: [3],
        updateEnabled: true,
      }),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({})) as {
        code?: string;
      };

      if (result.code === "duplicate_parameter") {
        return { success: true };
      }

      throw new Error("Subscription failed. Please try again.");
    }

    return { success: true };
  });
