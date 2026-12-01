import { handleApi } from "./api.js";
import { runScheduledNotifications } from "./notifications.js";

function assetCacheControl(path) {
  if (path === "/index.html" || path === "/manifest.webmanifest" || /^\/assets\/icon(?:\.svg|-(?:192|512)\.png)$/.test(path))
    return "public, max-age=0, must-revalidate";
  if (/^\/assets\/(?:app-[A-Z0-9]+\.(?:js|css)|chunk-[A-Z0-9]+\.js)$/i.test(path))
    return "public, max-age=31536000, immutable";
  if (/^\/assets\/(?:wallpapers\/|.*\.svg$)|\.(?:mp3|wav|ogg|webp|png|jpe?g)$/i.test(path))
    return "public, max-age=604800, stale-while-revalidate=2592000";
  if (/\.(?:json|css)$/i.test(path))
    return "public, max-age=3600, stale-while-revalidate=86400";
}

export default {
  async scheduled(controller, env, ctx) {
    await runScheduledNotifications(env, new Date(controller.scheduledTime));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handleApi(request, env);
    if (!env.ASSETS)
      return new Response("Static asset binding unavailable", { status: 503 });
    if (!["GET", "HEAD"].includes(request.method))
      return new Response("Method not allowed", { status: 405 });
    if (url.pathname === "/") url.pathname = "/index.html";
    const response = await env.ASSETS.fetch(new Request(url, request));
    const policy = assetCacheControl(url.pathname);
    if (!policy || (!response.ok && response.status !== 304)) return response;
    const cached = new Response(response.body, response);
    cached.headers.set("cache-control", policy);
    if (url.pathname === "/manifest.webmanifest") cached.headers.set("content-type", "application/manifest+json");
    return cached;
  },
};
