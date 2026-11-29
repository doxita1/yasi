import { bytesLimited, fail, RequestError } from "./api-shared.js";

function rejectTarget() {
  fail(400, "invalid_webhook", { message: "请使用可在公网访问的 HTTPS Webhook 地址。" });
}

// URL canonicalizes IPv4 shorthand and numeric hosts before this check.
function publicAddress(input) {
  let host;
  try {
    const address = input.replace(/^\[|\]$/g, "");
    host = new URL(address.includes(":") ? "https://[" + address + "]" : "https://" + address).hostname;
  } catch {
    return false;
  }
  if (host.startsWith("[")) {
    // Only global unicast. Exclude transition/tunnel, documentation and special-purpose ranges.
    const [first, second = "0"] = host.slice(1, -1).split(":");
    const group = parseInt(second || "0", 16);
    return /^[23][a-f0-9]{3}$/.test(first) &&
      !(first === "2001" && (group < 0x200 || group === 0xdb8)) &&
      first !== "2002" && !(first === "3fff" && group < 0x1000);
  }
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  const [a, b, c] = host.split(".").map(Number);
  return a !== 0 && a !== 10 && a !== 127 && a < 224 &&
    !(a === 100 && b >= 64 && b < 128) && !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b < 32) && !(a === 192 && b === 168) &&
    !(a === 192 && b === 0 && (c === 0 || c === 2)) &&
    !(a === 192 && b === 88 && c === 99) && !(a === 198 && (b === 18 || b === 19)) &&
    !(a === 198 && b === 51 && c === 100) && !(a === 203 && b === 0 && c === 113) &&
    host !== "168.63.129.16";
}

async function publicDns(host) {
  // The resolver receives only the hostname. The webhook path and query are credentials.
  const replies = await Promise.all(["A", "AAAA"].map(async (type) => {
    const url = new URL("https://cloudflare-dns.com/dns-query");
    url.search = new URLSearchParams({ name: host, type });
    const response = await fetch(new Request(url, {
      headers: { Accept: "application/dns-json" }, redirect: "manual", signal: AbortSignal.timeout(5000),
    }));
    if (!response.ok) throw Error("dns");
    const data = JSON.parse(new TextDecoder().decode(await bytesLimited(response, 65536)));
    if (data.Status !== 0 || data.TC) throw Error("dns");
    return (data.Answer || []).filter(row => row.type === 1 || row.type === 28).map(row => row.data);
  }));
  return replies.flat();
}

export async function checkedWebhookTarget(value, transport) {
  if (typeof value !== "string" || value.length > 4096 || !/^https:\/\//i.test(value) ||
      /[\s\\\x00-\x1f\x7f]/.test(value)) rejectTarget();
  let url;
  try { url = new URL(value); } catch { rejectTarget(); }
  if (url.protocol !== "https:" || url.username || url.password || url.hash) rejectTarget();
  const host = url.hostname.replace(/\.$/, "");
  let addresses;
  if (host.startsWith("[") || /^\d+(\.\d+){3}$/.test(host)) {
    addresses = [host.replace(/^\[|\]$/g, "")];
  } else {
    if (!host.includes(".") || !host.split(".").every(label => /^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(label)) ||
        /\.(?:localhost|local|internal|lan|home|localdomain|onion|test|invalid|arpa)$/.test(host)) rejectTarget();
    try { addresses = await (transport?.resolve || publicDns)(host); }
    catch { fail(400, "webhook_dns", { message: "无法解析 Webhook 的公网地址，请检查域名。" }); }
  }
  if (!addresses.length || !addresses.every(publicAddress)) rejectTarget();
  return { url, addresses };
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
