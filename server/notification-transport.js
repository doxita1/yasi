import { bytesLimited, fail, RequestError } from "./api-shared.js";
import { checkedPublicUrl } from "./public-url.js";

export function checkedWebhookTarget(value, transport) {
  return checkedPublicUrl(value, transport, {
    invalidCode: "invalid_webhook", invalidMessage: "请使用可在公网访问的 HTTPS Webhook 地址。",
    dnsCode: "webhook_dns", dnsMessage: "无法解析 Webhook 的公网地址，请检查域名。",
  });
}

export function validateResendKey(key) {
  if (typeof key !== "string" || !/^re_[a-zA-Z0-9_-]{5,250}$/.test(key))
    fail(400, "invalid_resend_key", { message: "请输入以 re_ 开头的 Resend API Key。" });
}

function splitUtf8(value, limit) {
  const parts = [];
  const encoder = new TextEncoder();
  let part = "", length = 0;
  for (const char of value) {
    const n = encoder.encode(char).length;
    if (length + n > limit) {
      parts.push(part);
      part = "";
      length = 0;
    }
    part += char;
    length += n;
  }
  if (part) parts.push(part);
  return parts;
}

function webhookMessages(url, { subject, text }) {
  const host = url.hostname.replace(/\.$/, "");
  const content = text.startsWith(subject + "\n") ? text : subject + "\n\n" + text;
  if (["open.feishu.cn", "open.larksuite.com"].includes(host))
    return [{ msg_type: "text", content: { text: content } }];
  if (host === "qyapi.weixin.qq.com")
    return splitUtf8(content, 2048).map(part => ({ msgtype: "text", text: { content: part } }));
  if (host === "oapi.dingtalk.com")
    return [{ msgtype: "text", text: { content } }];
  // Bark uses title/body. Both representations carry exactly the selected sections.
  return [{ title: subject, body: text, subject, text }];
}

function unconfirmed() {
  fail(502, "notification_uncertain", {
    message: "服务未确认完整投递，请先核对收件记录。定时日报出现此状态时，当天仅可手动再次投递。",
  });
}

async function postNotification(url, headers, payload, send, addresses) {
  const request = new Request(url, {
    method: "POST", headers, body: JSON.stringify(payload), redirect: "manual",
    credentials: "omit", signal: AbortSignal.timeout(12000),
  });
  let response;
  try { response = send ? await send(request, addresses) : await fetch(request); }
  catch { unconfirmed(); }
  const status = response.status;
  if (!response.ok || response.redirected) {
    await response.body?.cancel().catch(() => {});
    if (status >= 500) unconfirmed();
    const redirect = response.redirected || (status >= 300 && status < 400);
    fail(502, redirect ? "notification_redirect" : "notification_provider_error", {
      providerStatus: status,
      message: redirect ? "服务返回了重定向，已停止投递。" :
        "服务拒绝了请求（HTTP " + status + "），请核对通道凭据、发件域名及服务额度。",
    });
  }
  let result;
  try { result = new TextDecoder().decode(await bytesLimited(response, 65536)); }
  catch { unconfirmed(); }
  let data;
  try { data = JSON.parse(result); } catch { /* Generic receivers may return plain text or no body. */ }
  if (headers.Authorization && (typeof data?.id !== "string" || !data.id)) unconfirmed();
  if (data && (["errcode", "StatusCode"].some(k => k in Object(data) && Number(data[k]) !== 0) ||
      (typeof data.code === "number" && ![0, 200].includes(data.code)) || data.success === false))
    fail(502, "notification_rejected", { message: "服务未接受消息，请检查机器人的权限和安全设置。" });
}

export async function deliverNotification(env, config, secret, digest, operationId) {
  try {
    const headers = { "Content-Type": "application/json", "Idempotency-Key": operationId };
    if (config.channel === "resend") {
      validateResendKey(secret);
      headers.Authorization = "Bearer " + secret;
      await postNotification("https://api.resend.com/emails", headers, {
        from: config.fromEmail || "onboarding@resend.dev", to: [config.email],
        subject: digest.subject, html: digest.html, text: digest.text,
      });
    } else {
      const transport = env.NOTIFICATION_TRANSPORT;
      const { url, addresses } = await checkedWebhookTarget(secret, transport);
      const messages = webhookMessages(url, digest);
      for (const [i, message] of messages.entries()) {
        headers["Idempotency-Key"] = operationId + "/" + i;
        // In preview the transport pins these IPs on the TLS socket. Worker global
        // fetch uses Cloudflare public egress; never route user URLs through VPC bindings.
        try { await postNotification(url, headers, message, transport?.fetch, addresses); }
        catch (error) {
          if (i > 0) unconfirmed();
          throw error;
        }
      }
    }
  } catch (error) {
    if (error instanceof RequestError && error.details.message) throw error;
    fail(502, "notification_network", { message: "投递连接失败或响应异常，请检查通道状态后重试。" });
  }
}
