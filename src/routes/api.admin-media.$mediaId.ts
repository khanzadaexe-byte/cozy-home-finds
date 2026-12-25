import { createFileRoute } from "@tanstack/react-router";
import { isStoreOwner } from "../lib/admin-auth.server";

const API = "https://cozy-home-reviews-api.khanempire0-7.workers.dev";

export const Route = createFileRoute(
  "/api/admin-media/$mediaId" as never,
)({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const mediaId = (params as { mediaId: string }).mediaId;

        if (!(await isStoreOwner())) {
          return new Response("Unauthorized", { status: 401 });
        }

        const secret = process.env.ADMIN_SECRET;

        if (!secret) {
          return new Response("Server configuration missing", {
            status: 500,
          });
        }

        if (!/^[a-f0-9-]{36}$/i.test(mediaId)) {
          return new Response("Invalid media ID", { status: 400 });
        }

        const response = await fetch(
          `${API}/admin/media/${encodeURIComponent(mediaId)}`,
          {
            headers: {
              "X-Admin-Secret": secret,
            },
            cache: "no-store",
          },
        );

        if (!response.ok) {
          return new Response("Media unavailable", {
            status: response.status,
          });
        }

        return new Response(response.body, {
          headers: {
            "Content-Type":
              response.headers.get("Content-Type") ||
              "application/octet-stream",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
