import { AI_MODEL_OPTIONS, providerEndpoint } from "../public/ai-model-options.js";
import { RequestError, bytesLimited, fail, json } from "./api-shared.js";
import { checkedPublicUrl } from "./public-url.js";

const modelPattern = /^[a-zA-Z0-9](?:[a-zA-Z0-9_.:@/-]{0,158}[a-zA-Z0-9])?$/;
const budgets = { low: 1024, medium: 2048, high: 4096 };
const baseUrlErrors = {
  invalidCode: "invalid_base_url", invalidMessage: "请输入可从公网访问的 HTTPS 接口地址。",
  dnsCode: "invalid_base_url", dnsMessage: "无法解析接口的公网地址，请检查域名。",
};

function validModelId(provider, model) {
  return typeof model === "string" && modelPattern.test(model) && !model.includes("..") &&
    !model.includes("//") && (provider !== "gemini" || !model.includes("/"));
}
export function validateModelId(provider, model) {
  if (!validModelId(provider, model)) fail(400, "invalid_model");
}

async function checkedProviderUrl(provider, value, transport, apiKey) {
  const target = await checkedPublicUrl(value, transport, baseUrlErrors);
  if (provider === "gemini") {
    for (const [name, param] of target.url.searchParams) {
      if (["key", "x-goog-api-key"].includes(name.toLowerCase()) || (apiKey && param.includes(apiKey)))
        fail(400, "invalid_base_url", { message: "请从接口地址移除密钥参数，并在 API Key 栏单独填写 Gemini 密钥。" });
    }
  }
  return target;
}

export async function validateBaseUrl(env, value, provider) {
  if (value === "" || value === null) return "";
  const { url } = await checkedProviderUrl(provider, value, env.AI_TRANSPORT || env.NOTIFICATION_TRANSPORT);
  return url.href;
}

async function providerTarget(env, provider, baseUrl, model, apiKey) {
  if (!Object.hasOwn(AI_MODEL_OPTIONS, provider)) fail(400, "unknown_provider");
  const config = AI_MODEL_OPTIONS[provider];
  if (config.requireCustomUrl && !baseUrl) fail(409, "base_url_required");

  // Official hosts can use preview's regular outbound proxy. For user endpoints,
  // preview's direct transport pins the verified addresses on its TLS connection.
  const transport = env.AI_TRANSPORT || (baseUrl ? env.NOTIFICATION_TRANSPORT : undefined);
  let checked;
  if (baseUrl || transport?.resolve)
    checked = await checkedProviderUrl(provider, baseUrl || config.defaultUrl, transport, apiKey);
  const endpoint = providerEndpoint(provider, checked?.url.href || "", model);
  return { ...endpoint, transport, addresses: checked?.addresses };
}

export function validateProviderKey(provider, key) {
  if (
    typeof key !== "string" ||
    !/^[!-~]{5,4096}$/.test(key) ||
    /[\\'"`]/.test(key)
  )
    fail(400, "invalid_api_key");
  if (provider === "ark" && /^sk-(?:proj|svcacct)-/.test(key))
    fail(400, "provider_key_mismatch");
}

function rejectProvider(status, error, provider, model, details = {}) {
  // Upstream errors can echo credentials. Only use them to select our own diagnostics.
  const reasons = Array.isArray(error?.details) ? error.details.map(item => item?.reason) : [];
  const signature = [error?.code, error?.type, error?.status, ...reasons]
    .filter((part) => typeof part === "string")
    .join(" ")
    .toLowerCase();
  if (status === 400) {
    const parameters = [error?.param, signature, error?.message, error]
      .filter((part) => typeof part === "string").join(" ");
    const info = { providerStatus: status, provider, model, ...details };
    if (error?.param === "reasoning" || /reasoning[\W_]*effort|['"]reasoning['"]/i.test(parameters))
      fail(502, "upstream_reasoning_effort", {
        ...info, message: "当前模型拒绝了推理强度参数。请将推理强度切回自动（auto）后重试。",
      });
    if (/service[\s_-]*tier/i.test(parameters))
      fail(502, "upstream_service_tier", {
        ...info, message: "当前模型或账号不支持此服务档位。请关闭 Fast 极速通道后重试。",
      });
  }
  let code;
  if (
    /unsupported_country|country.*not_supported|region.*not_supported/.test(
      signature,
    )
  )
    code = "upstream_region";
  else if (
    status === 402 || /insufficient_quota|billing_hard_limit|insufficient_balance|accountoverdue/.test(
      signature,
    )
  )
    code = "upstream_quota";
  else if (
    /model_not_found|modelnotopen|invalidendpointormodel|modelnotfound|endpointnotfound|model.*(access|permission|not_available)/.test(
      signature,
    ) ||
    error?.status === "NOT_FOUND" ||
    status === 404
  )
    code = "upstream_model";
  else if (
    status === 401 ||
    /invalid_api_key|api_key_invalid|authentication_?error|unauthenticated/.test(signature)
  )
    code = "upstream_auth";
  else if (status === 403 || /permission_(error|denied)/.test(signature)) code = "upstream_permission";
  else if (status === 429 || /rate_limit|resource_exhausted/.test(signature)) code = "upstream_limit";
  else if ([400, 422].includes(status) || /invalid_request_error|invalid_argument/.test(signature)) code = "upstream_request";
  else if (status === 408 || status === 504) code = "upstream_timeout";
  else if (status >= 500 || /overloaded_error|api_error/.test(signature)) code = "upstream_service";
  else code = "provider_rejected";
  fail(502, code, { providerStatus: status, provider, model, ...details });
}
function transportFailure(error, stage, details) {
  const codes = [
    error,
    error?.cause,
    ...(Array.isArray(error?.cause?.errors) ? error.cause.errors : []),
  ]
    .filter(Boolean)
    .flatMap((item) => [item.name, item.code])
    .filter((item) => typeof item === "string");
  let reason = "network";
  if (
    codes.some((code) =>
      /^(TimeoutError|AbortError|ETIMEDOUT|UND_ERR_(CONNECT|HEADERS|BODY)_TIMEOUT)$/.test(
        code,
      ),
    )
  )
    reason = "timeout";
  else if (
    codes.some((code) => /^(ECONNRESET|EPIPE|UND_ERR_SOCKET)$/.test(code))
  )
    reason = "connection_reset";
  else if (codes.some((code) => /^(ENOTFOUND|EAI_AGAIN)$/.test(code)))
    reason = "dns";
  else if (
    codes.some((code) =>
      /^(ERR_TLS_|ERR_SSL_|CERT_|UNABLE_TO_VERIFY_|UNABLE_TO_GET_ISSUER|DEPTH_ZERO_SELF_SIGNED_CERT|SELF_SIGNED_CERT)/.test(
        code,
      ),
    )
  )
    reason = "tls";
  return new RequestError(
    502,
    reason === "timeout" ? "upstream_timeout" : "provider_unreachable",
    { ...details, stage, reason },
  );
}
async function postToProvider(target, headers, payload, timeoutMs, details) {
  let request;
  try {
    request = new Request(target.url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw transportFailure(error, "request_setup", details);
  }
  let response;
  try {
    response = target.transport?.fetch ? await target.transport.fetch(request, target.addresses) : await fetch(request);
  } catch (error) {
    throw transportFailure(error, "response_headers", details);
  }
  if (response.redirected || (response.status >= 300 && response.status < 400)) {
    response.body?.cancel().catch(() => {});
    fail(502, "upstream_redirect", {
      ...details,
      providerStatus: response.status,
      stage: "response_headers",
      reason: "redirect",
    });
  }
  let text;
  try {
    text = new TextDecoder().decode(await bytesLimited(response, 2 * 1024 * 1024));
  } catch (error) {
    if (error instanceof RequestError && error.status === 413) {
      response.body?.cancel().catch(() => {});
      fail(502, "invalid_provider_response", { ...details, providerStatus: response.status, stage: "response_body" });
    }
    throw transportFailure(error, "response_body", {
      ...details,
      providerStatus: response.status,
    });
  }
  let content = null;
  try {
    content = JSON.parse(text);
  } catch {
    // Non-JSON gateway responses are classified by the caller using the HTTP status.
  }
  return { response, content, plainError: response.status === 400 && !content ? text : undefined };
}

export async function checkProviderNetwork(env = {}, provider = "openai") {
  if (!Object.hasOwn(AI_MODEL_OPTIONS, provider)) fail(400, "unknown_provider");
  if (!AI_MODEL_OPTIONS[provider].defaultUrl) fail(400, "probe_unsupported");
  // The anonymous probe always uses the catalog's endpoint, including when an
  // account has overridden its URL. No account credential is read or attached.
  const target = await providerTarget(env, provider, "", AI_MODEL_OPTIONS[provider].presets.daily[0]);
  const headers = { Accept: "application/json", "Content-Type": "application/json" };
  if (provider === "anthropic") headers["anthropic-version"] = "2023-06-01";
  for (let attempts = 1; attempts <= 2; attempts++) {
    let result;
    try {
      result = await postToProvider(target, headers, {}, 6000, { provider, attempts });
    } catch (error) {
      if (attempts === 1 && error.details?.stage !== "request_setup" &&
          ["upstream_timeout", "provider_unreachable"].includes(error.message)) continue;
      throw error;
    }
    const { response, content } = result;
    const details = { provider, providerStatus: response.status, attempts };
    const error = content?.error || (content?.code ? content : null);
    if (/unsupported_country|country.*not_supported|region.*not_supported/i.test(error?.code || ""))
      fail(502, "upstream_region", details);
    if (error && (typeof error === "object" || (provider !== "openai" && typeof error === "string"))) {
      // Gemini and other official APIs can reject a keyless, empty POST with
      // an explicit permission or argument error before authentication.
      if (response.status === 401 || (provider !== "openai" && [400, 403, 422].includes(response.status)))
        return json({ reachable: true, ...details });
    }
    if (!error || response.status === 403 || response.ok) fail(502, "probe_gateway", details);
    rejectProvider(response.status, error, provider, undefined, { attempts });
  }
}

function wireRequest(protocol, { provider, model, apiKey, messages, testing, origin }, effort, fastMode) {
  const config = AI_MODEL_OPTIONS[provider];
  const headers = { "Content-Type": "application/json" };
  const maxTokens = testing ? 1800 : 3500;
  if (protocol === "openai-responses" || protocol === "openai-chat") {
    headers.Authorization = "Bearer " + apiKey;
    if (protocol === "openai-responses") {
      return { headers, payload: {
        model, input: messages, store: false, max_output_tokens: maxTokens,
        ...(effort === "auto" ? {} : { reasoning: { effort } }),
        ...(config.supportsFastMode && fastMode ? { service_tier: "priority" } : {}),
      } };
    }
    if (provider === "openrouter") {
      headers["HTTP-Referer"] = origin || "https://yasi-study-room.blissfulduet2.chatgpt.site";
      headers["X-Title"] = "IELTS Studio";
    }
    return { headers, payload: {
      model, messages, max_tokens: maxTokens, ...(effort === "auto" ? {} : { reasoning_effort: effort }),
    } };
  }
  const system = messages.filter(m => m.role === "system").map(m => m.content).join("\n");
  const userMessages = messages.filter(m => m.role === "user");
  const budget = budgets[effort];
  if (protocol === "anthropic-messages") {
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
    return { headers, payload: {
      model, system, messages: userMessages,
      max_tokens: budget ? Math.max(maxTokens, budget + 1800) : maxTokens,
      ...(budget ? { thinking: { type: "enabled", budget_tokens: budget } } : {}),
    } };
  }
  headers["x-goog-api-key"] = apiKey;
  return { headers, payload: {
    systemInstruction: { parts: [{ text: system }] },
    contents: userMessages.map(m => ({ role: "user", parts: [{ text: m.content }] })),
    generationConfig: { maxOutputTokens: maxTokens, ...(budget ? { thinkingConfig: { thinkingBudget: budget } } : {}) },
  } };
}

function textParts(parts, matches) {
  return (Array.isArray(parts) ? parts : [])
    .filter(part => typeof part?.text === "string" && matches(part))
    .map(part => part.text).join("\n").trim();
}
function responseText(protocol, result) {
  switch (protocol) {
    case "openai-responses": {
      if (typeof result.output_text === "string" && result.output_text.trim()) return result.output_text.trim();
      const parts = (Array.isArray(result.output) ? result.output : [])
        .filter(item => item?.type === "message" && item.role === "assistant")
        .flatMap(item => Array.isArray(item.content) ? item.content : []);
      return textParts(parts, part => part.type === "output_text");
    }
    case "openai-chat": {
      const content = result.choices?.[0]?.message?.content;
      return typeof content === "string" ? content.trim() : textParts(content, part => part.type === "text");
    }
    case "anthropic-messages":
      return textParts(result.content, part => part.type === "text");
    case "gemini-generate":
      return textParts(result.candidates?.[0]?.content?.parts, part => !part.thought);
  }
}

export async function callAIProvider(env, options) {
  const { provider, model, apiKey, baseUrl, testing } = options;
  validateModelId(provider, model);
  validateProviderKey(provider, apiKey);
  const target = await providerTarget(env, provider, baseUrl, model, apiKey);
  const config = AI_MODEL_OPTIONS[provider];
  const requested = options.reasoningEffort ?? "auto";
  const reasoningEffort = config.reasoningEfforts.includes(requested) ? requested : config.reasoningEfforts.at(-1);
  const fastMode = Boolean(options.fastMode);
  const { headers, payload } = wireRequest(target.protocol, options, reasoningEffort, fastMode);
  const { response, content: result, plainError } = await postToProvider(target, headers, payload, 55000, { provider, model });
  if (!response.ok || result?.error || result?.status === "failed")
    rejectProvider(response.status, result?.error ?? result ?? plainError, provider, model);
  if (!result || typeof result !== "object")
    fail(502, "invalid_provider_response", { provider, model, providerStatus: response.status, stage: "response_body" });
  const text = responseText(target.protocol, result);
  if (!text) fail(502, "empty_provider_response", { provider, model });
  if (testing && !(/\bshe\s+goes\s+to\s+work\b/i.test(text.replace(/[*_\x60]/g, "")) &&
      /[\u3400-\u9fff]/u.test(text)))
    fail(502, "unexpected_test_response", { provider, model });
  const serviceTier = config.supportsFastMode &&
    ["auto", "default", "priority", "flex", "scale", "ultrafast"].includes(result.service_tier)
    ? result.service_tier : null;
  const version = result.model ?? result.modelVersion;
  const servedModel = validModelId(provider, version) && version !== model && !version.includes(apiKey) ? version : undefined;
  return { text, provider, model, servedModel, reasoningEffort, fastMode, serviceTier };
}
