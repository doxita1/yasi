import { handleApi } from "./api.js";
import { runScheduledNotifications } from "./notifications.js";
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
    return env.ASSETS.fetch(new Request(url, request));
  },
};
