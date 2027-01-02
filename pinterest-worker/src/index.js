const json = (data, status = 200) =>
  Response.json(data, { status });

function validSecret(value, expected) {
  if (!value || !expected || value.length !== expected.length) return false;

  let difference = 0;
  for (let i = 0; i < value.length; i++) {
    difference |= value.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return difference === 0;
}

async function authorized(request, env) {
  const supplied = request.headers.get("x-internal-secret") || "";
  return validSecret(supplied, env.INTERNAL_API_SECRET || "");
}

async function getSettings(env) {
  return env.DB.prepare(
    "SELECT automation_enabled, interval_minutes, last_scan_at, next_publish_at, updated_at FROM settings WHERE id = 1"
  ).first();
}

async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/health" && request.method === "GET") {
    return json({
      status: "ok",
      service: "Cozy Home Finds Pinterest Automation"
    });
  }

  if (!path.startsWith("/api/")) {
    return new Response("Not Found", { status: 404 });
  }

  if (!(await authorized(request, env))) {
    return json({ error: "Unauthorized" }, 401);
  }

  if (path === "/api/settings" && request.method === "GET") {
    return json({ settings: await getSettings(env) });
  }

  if (path === "/api/settings" && request.method === "POST") {
    const body = await request.json().catch(() => null);

    if (!body || typeof body.enabled !== "boolean") {
      return json({ error: "enabled must be true or false" }, 400);
    }

    const interval = Number(body.interval_minutes ?? 60);

    if (!Number.isInteger(interval) || interval < 5 || interval > 10080) {
      return json({ error: "Interval must be between 5 and 10080 minutes" }, 400);
    }

    await env.DB.prepare(
      `UPDATE settings
       SET automation_enabled = ?, interval_minutes = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`
    ).bind(body.enabled ? 1 : 0, interval).run();

    return json({ settings: await getSettings(env) });
  }

  if (path === "/api/pins" && request.method === "GET") {
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit")) || 50)
    );

    const status = url.searchParams.get("status");

    let query = "SELECT * FROM pins";
    let statement;

    if (status) {
      statement = env.DB.prepare(
        `${query} WHERE status = ? ORDER BY created_at DESC LIMIT ?`
      ).bind(status, limit);
    } else {
      statement = env.DB.prepare(
        `${query} ORDER BY created_at DESC LIMIT ?`
      ).bind(limit);
    }

    const result = await statement.all();
    return json({ pins: result.results || [] });
  }

  if (path === "/api/history" && request.method === "GET") {
    const result = await env.DB.prepare(
      "SELECT * FROM publishing_history ORDER BY created_at DESC LIMIT 100"
    ).all();

    return json({ history: result.results || [] });
  }

  if (path === "/api/sync" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const products = body?.products;

    if (!Array.isArray(products) || products.length > 500) {
      return json({ error: "products must be an array of up to 500 items" }, 400);
    }

    const now = new Date().toISOString();
    let synced = 0;
    let skipped = 0;

    for (const product of products) {
      if (
        !product ||
        typeof product.id !== "string" ||
        typeof product.title !== "string" ||
        typeof product.url !== "string" ||
        !product.url.startsWith("https://cozy-home-finds.whop.site/products/")
      ) {
        skipped++;
        continue;
      }

      const snapshot = {
        id: product.id,
        title: product.title,
        headline: product.headline || null,
        description: product.description || null,
        url: product.url,
        image: product.image || null,
        gallery: Array.isArray(product.gallery) ? product.gallery : [],
        category: product.category || null,
        subcategory: product.subcategory || null
      };

      const snapshotJson = JSON.stringify(snapshot);
      const hashBytes = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(snapshotJson)
      );
      const sourceHash = [...new Uint8Array(hashBytes)]
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");

      const existing = await env.DB.prepare(
        "SELECT id, status, source_hash FROM pins WHERE product_id = ? AND pin_type = 'product' LIMIT 1"
      ).bind(product.id).first();

      if (existing) {
        if (existing.source_hash !== sourceHash && existing.status !== "published") {
          await env.DB.prepare(
            `UPDATE pins SET title = ?, description = ?, image_url = ?,
             product_url = ?, source_hash = ?, product_snapshot_json = ?,
             updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`
          ).bind(
            product.title,
            product.description || product.headline || "",
            product.image || null,
            product.url,
            sourceHash,
            snapshotJson,
            existing.id
          ).run();
        }
        synced++;
        continue;
      }

      const pinId = crypto.randomUUID();
      const initialStatus = product.image ? "needs_board_mapping" : "needs_image";

      await env.DB.prepare(
        `INSERT INTO pins (
          id, product_id, pin_type, title, description, image_url,
          product_url, keywords_json, status, source_hash,
          product_snapshot_json, created_at, updated_at
        ) VALUES (?, ?, 'product', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        pinId,
        product.id,
        product.title,
        product.description || product.headline || "",
        product.image || null,
        product.url,
        JSON.stringify([]),
        initialStatus,
        sourceHash,
        snapshotJson,
        now,
        now
      ).run();

      await env.DB.prepare(
        `INSERT INTO publishing_history (pin_id, action, status, message)
         VALUES (?, 'product_sync', ?, 'Product added to automation queue')`
      ).bind(pinId, initialStatus).run();

      synced++;
    }

    await env.DB.prepare(
      "UPDATE settings SET last_scan_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1"
    ).bind(now).run();

    return json({ synced, skipped, scanned_at: now });
  }

  return json({ error: "Route not found" }, 404);
}

async function runScheduler(env) {
  const settings = await getSettings(env);

  if (!settings || settings.automation_enabled !== 1) {
    console.log("Pinterest automation is OFF.");
    return;
  }

  const duePins = await env.DB.prepare(
    `SELECT id, status, scheduled_at FROM pins
     WHERE status = 'pending'
     AND (scheduled_at IS NULL OR scheduled_at <= ?)
     ORDER BY COALESCE(scheduled_at, created_at) ASC
     LIMIT 10`
  ).bind(new Date().toISOString()).all();

  console.log(`Automation ON. Due Pins: ${duePins.results.length}`);

  // Actual Pinterest publishing remains disabled until API approval and OAuth.
}

export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env);
    } catch (error) {
      console.error("Pinterest Worker error:", error);
      return json({ error: "Internal server error" }, 500);
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runScheduler(env));
  }
};
