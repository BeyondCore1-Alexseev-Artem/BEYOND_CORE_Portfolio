/** Cloudflare Worker relay for the public launch brief. */
const maxBodyBytes = 48000;
const encoder = new TextEncoder();
const json = (body, status, headers) => Response.json(body, { status, headers });
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!env.BRIEF_ORIGIN || origin !== env.BRIEF_ORIGIN) {
      return json({ ok: false }, 403);
    }
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      Vary: "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return json({ ok: false }, 405, headers);
    if (!env.TELEGRAM_BOT_TOKEN || !/^-?\d+$/.test(env.TELEGRAM_CHAT_ID || "") || !env.BRIEF_RATE_LIMIT) {
      return json({ ok: false }, 503, headers);
    }
    if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json") ||
        Number(request.headers.get("Content-Length")) > maxBodyBytes || !request.body) {
      return json({ ok: false }, 400, headers);
    }
    const rate = await env.BRIEF_RATE_LIMIT.limit({
      key: request.headers.get("CF-Connecting-IP") || "unknown",
    });
    if (!rate.success) return json({ ok: false }, 429, headers);
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let raw = "";
    let size = 0;
    let data;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBodyBytes) {
          await reader.cancel();
          return json({ ok: false }, 413, headers);
        }
        raw += decoder.decode(value, { stream: true });
      }
      data = JSON.parse(raw + decoder.decode());
    } catch {
      return json({ ok: false }, 400, headers);
    }
    if (!data || typeof data.name !== "string" || !data.name.trim() || data.name.length > 240 ||
        typeof data.text !== "string" || !data.text.startsWith("Бриф на запуск сайта\n")) {
      return json({ ok: false }, 400, headers);
    }
    const name = data.name.trim().replace(/[\r\n]+/g, " ");
    const date = new Intl.DateTimeFormat("ru-RU", {
      dateStyle: "long", timeStyle: "short", timeZone: "Europe/Moscow",
    }).format(new Date());
    const heading = "Бриф на запуск сайта\nИмя и фамилия: " + name + "\nДата: " + date + " (МСК)";
    const text = heading + "\n" + data.text.split("\n").slice(3).join("\n");
    const payload = new FormData();
    payload.set("chat_id", env.TELEGRAM_CHAT_ID);
    const long = text.length > 3900;
    if (long) {
      payload.set("caption", heading);
      payload.set("document", new Blob([encoder.encode(text)], { type: "text/plain;charset=utf-8" }), "brief.txt");
    } else {
      payload.set("text", text);
      payload.set("link_preview_options", JSON.stringify({ is_disabled: true }));
    }
    try {
      const result = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN +
        "/" + (long ? "sendDocument" : "sendMessage"), {
          method: "POST",
          body: payload,
          signal: AbortSignal.timeout(12000),
        });
      return result.ok && (await result.json()).ok
        ? json({ ok: true }, 200, headers)
        : json({ ok: false }, 502, headers);
    } catch {
      return json({ ok: false }, 502, headers);
    }
  },
};
