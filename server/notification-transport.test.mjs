import test from "node:test";
import assert from "node:assert/strict";
import { checkedWebhookTarget, deliverNotification } from "./notification-transport.js";
import { fixture } from "./test-fixture.mjs";

test("Worker DNS validation checks A and AAAA answers, without disclosing the webhook path", async t => {
  const resolverCalls = [];
  let privateAnswer = false;
  t.mock.method(globalThis, "fetch", async request => {
    const url = new URL(request.url);
    assert.equal(url.origin + url.pathname, "https://cloudflare-dns.com/dns-query");
    assert.equal(url.searchParams.get("name"), "push.example.com");
    assert.equal(request.redirect, "manual");
    assert.ok(!request.url.includes("secret"));
    const type = url.searchParams.get("type");
    resolverCalls.push(type);
    return Response.json({ Status: 0, Answer: type === "A" ? [{ type: 1, data: "8.8.8.8" }] :
      [{ type: 28, data: privateAnswer ? "fd00::1" : "2001:4860:4860::8888" }] });
  });
  const value = "https://push.example.com/secret?secret=value";
  assert.deepEqual((await checkedWebhookTarget(value)).addresses, ["8.8.8.8", "2001:4860:4860::8888"]);
  privateAnswer = true;
  await assert.rejects(checkedWebhookTarget(value), { message: "invalid_webhook" });
  assert.deepEqual(resolverCalls.sort(), ["A", "A", "AAAA", "AAAA"]);
});

test("a response lost after dispatch holds the daily claim until the owner explicitly forces another send", async () => {
  const { env, call } = fixture();
  let deliveries = 0;
  env.NOTIFICATION_TRANSPORT = {
    resolve: async () => ["1.1.1.1"],
    async fetch() {
      deliveries++;
      if (deliveries === 1) throw Error("sensitive transport diagnostics");
      return Response.json({ success: true });
    },
  };
  assert.equal((await call("notifications", "PUT", {
    enabled: true, channel: "webhook", secret: "https://push.example.com/secret", sendTime: "00:00",
  })).status, 200);
  const { cronToken } = await (await call("notifications/token", "POST")).json();
  const dispatch = force => call("notifications/dispatch", "POST", { force }, "", { authorization: "Bearer " + cronToken });
  const failed = await (await dispatch(false)).json();
  assert.equal(failed.error, "notification_uncertain");
  const state = await (await call("notifications")).json();
  assert.equal(state.logs[0].status, "uncertain");
  assert.ok(!JSON.stringify(state).includes("sensitive transport diagnostics"));
  assert.equal((await (await dispatch(false)).json()).skipped, "delivery_unconfirmed");
  assert.equal(deliveries, 1);
  assert.equal((await (await dispatch(true)).json()).sent, true);
  assert.equal(deliveries, 2);
});

test("a partial WeCom delivery has an uncertain outcome and respects each message's UTF-8 size limit", async () => {
  let calls = 0;
  const env = { NOTIFICATION_TRANSPORT: {
    resolve: async () => ["1.1.1.1"],
    async fetch(request) {
      assert.equal(request.redirect, "manual");
      const { msgtype, text } = await request.json();
      assert.equal(msgtype, "text");
      assert.ok(Buffer.byteLength(text.content) <= 2048);
      return Response.json({ errcode: ++calls === 1 ? 0 : 40001 });
    },
  } };
  await assert.rejects(deliverNotification(env, { channel: "webhook" },
    "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=fixture",
    { subject: "拾阶日报", text: "复习📖\n".repeat(600) }, "test-id"), { message: "notification_uncertain" });
  assert.equal(calls, 2);
});
