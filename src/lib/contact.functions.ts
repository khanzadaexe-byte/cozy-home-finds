import { createServerFn } from "@tanstack/react-start";

type ContactInput = {
  name?: string;
  email: string;
  message: string;
};

export const sendContactMessage = createServerFn({ method: "POST" })
  .validator((input: ContactInput): unknown => input)
  .handler(async ({ data }) => {
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim() : "";
    const message = typeof data.message === "string" ? data.message.trim() : "";

    if (
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !message ||
      message.length > 5000 ||
      name.length > 100
    ) {
      throw new Error("Please enter valid contact details and try again.");
    }

    const accessKey = process.env.WEB3FORMS_ACCESS_KEY;

    if (!accessKey) {
      throw new Error("Contact form is temporarily unavailable.");
    }

    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        access_key: accessKey,
        subject: "New Contact Message - Cozy Home Finds",
        from_name: "Cozy Home Finds Website",
        name: name || "Not provided",
        email,
        message,
      }),
    });

    const result = (await response.json()) as {
      success?: boolean;
    };

    if (!response.ok || result.success !== true) {
      throw new Error("Your message could not be sent. Please try again.");
    }

    return { success: true };
  });
