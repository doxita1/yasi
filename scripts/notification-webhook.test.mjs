import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import { once } from "node:events";
import { previewWebhookTransport } from "./notification-webhook.mjs";

test("local webhook TLS connects to the checked address even when a global proxy is configured", async t => {
  const seen = { target: 0, proxy: 0 };
  async function listener(name) {
    const server = net.createServer(socket => {
      seen[name]++;
      socket.destroy();
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => new Promise(resolve => server.close(resolve)));
    return server.address().port;
  }
  const target = await listener("target");
  const proxy = await listener("proxy");
  // Node releases without global env proxy support still exercise DNS pinning.
  const restore = http.setGlobalProxyFromEnv?.({ HTTPS_PROXY: "http://127.0.0.1:" + proxy });
  try {
    // Transport-only fixture: both listeners are local. The API validates public
    // addresses before invoking this lower-level adapter in normal operation.
    const req = new Request("https://pinned-fixture.invalid:" + target + "/hook", {
      method: "POST", body: "{}", signal: AbortSignal.timeout(3000),
    });
    await assert.rejects(previewWebhookTransport.fetch(req, ["127.0.0.1"]));
    assert.deepEqual(seen, { target: 1, proxy: 0 });
  } finally { restore?.(); }
});
