export const AI_PROVIDER_GROUPS = {
  global: "国际主流官方",
  china: "国内主流官方（免代理直连）",
  gateway: "聚合平台与自定义兼容",
};

const standardEfforts = ["auto", "low", "medium", "high"];
const extendedEfforts = [...standardEfforts, "xhigh", "max"];
const distinctivePrefixes = {
  openai: ["sk-proj-", "sk-svcacct-"],
  anthropic: ["sk-ant-"],
  gemini: ["AIza"],
  xai: ["xai-"],
  openrouter: ["sk-or-v1-"],
  groq: ["gsk_"],
};

export function detectKeyProvider(key) {
  return Object.keys(distinctivePrefixes).find((id) =>
    distinctivePrefixes[id].some((prefix) => key.startsWith(prefix))
  );
}

function provider(id, group, metadata) {
  return {
    id, group, protocol: "openai-chat", billing: "",
    reasoningEfforts: ["auto"], supportsFastMode: false,
    supportsCustomUrl: true, requireCustomUrl: false,
    keyPrefixHint: distinctivePrefixes[id]?.join(" / ") || "",
    ...metadata,
  };
}

// The first model in each list is the default for a new account.
export const AI_MODEL_OPTIONS = {
  openai: provider("openai", "global", {
    name: "OpenAI 官方 · GPT", shortName: "OpenAI",
    protocol: "openai-responses",
    defaultUrl: "https://api.openai.com/v1/responses",
    guide: "https://platform.openai.com/api-keys",
    pricing: "https://developers.openai.com/api/docs/pricing",
    billing: "https://platform.openai.com/settings/organization/billing/overview",
    supportsFastMode: true,
    presets: {
      daily: ["gpt-6-luna", "gpt-6-sol", "gpt-6.1-sol", "gpt-6.2-sol", "gpt-6.2-astra", "gpt-5.4-mini", "gpt-4.1-mini"],
      deep: ["gpt-6.2-sol", "gpt-6.2-astra", "gpt-6.1-sol", "gpt-6.1-terra", "gpt-6-astra", "gpt-5.4"],
    },
    reasoningEfforts: extendedEfforts,
    note: "API 按用量计费，账单独立于 ChatGPT 订阅。",
  }),
  anthropic: provider("anthropic", "global", {
    name: "Anthropic 官方 · Claude", shortName: "Claude",
    protocol: "anthropic-messages",
    defaultUrl: "https://api.anthropic.com/v1/messages",
    guide: "https://console.anthropic.com/settings/keys",
    pricing: "https://www.anthropic.com/pricing#api",
    presets: {
      daily: ["claude-haiku-5-5", "claude-sonnet-5-5", "claude-sonnet-4-5"],
      deep: ["claude-opus-5-5", "claude-fable-5-2", "claude-sonnet-5-5", "claude-opus-4-5"],
    },
    reasoningEfforts: standardEfforts,
    note: "如需深入分析，可为支持思考的 Claude 模型选择推理强度。",
  }),
  gemini: provider("gemini", "global", {
    name: "Google AI · Gemini", shortName: "Gemini",
    protocol: "gemini-generate",
    defaultUrl: "https://generativelanguage.googleapis.com/v1beta",
    guide: "https://aistudio.google.com/apikey",
    pricing: "https://ai.google.dev/pricing",
    presets: {
      daily: ["gemini-4-neon", "gemini-2.5-flash", "gemini-2.5-flash-lite"],
      deep: ["gemini-4-carbon", "gemini-2.5-pro", "gemini-4-neon"],
    },
    reasoningEfforts: standardEfforts,
    note: "填写 Google AI Studio 的模型 ID，省略 models/ 前缀。",
  }),
  xai: provider("xai", "global", {
    name: "xAI · Grok", shortName: "Grok",
    defaultUrl: "https://api.x.ai/v1/chat/completions",
    guide: "https://console.x.ai/",
    pricing: "https://docs.x.ai/docs/models",
    presets: {
      daily: ["grok-3-mini", "grok-4.20", "grok-4.7"],
      deep: ["grok-4.7", "grok-4.20", "grok-3"],
    },
    reasoningEfforts: ["auto", "low", "high"],
    note: "在 xAI 控制台确认团队可用的模型与余额。",
  }),
  ark: provider("ark", "china", {
    name: "火山方舟 · 豆包", shortName: "豆包",
    protocol: "openai-responses",
    defaultUrl: "https://ark.cn-beijing.volces.com/api/v3/responses",
    guide: "https://console.volcengine.com/ark/region:cn-beijing/apiKey",
    pricing: "https://docs.volcengine.com/docs/ark/model-pricing?lang=zh",
    presets: {
      daily: ["doubao-seed-2-1-lite-260915", "doubao-seed-2-0-lite", "doubao-1-5-lite-32k-250115"],
      deep: ["doubao-seed-2-1-pro-260915", "doubao-seed-2-0-pro", "doubao-1-5-thinking-pro-250415"],
    },
    reasoningEfforts: standardEfforts,
    note: "也可填写方舟控制台的推理接入点 ID。",
  }),
  deepseek: provider("deepseek", "china", {
    name: "DeepSeek · 深度求索", shortName: "DeepSeek",
    defaultUrl: "https://api.deepseek.com/chat/completions",
    guide: "https://platform.deepseek.com/api_keys",
    pricing: "https://api-docs.deepseek.com/zh-cn/quick_start/pricing",
    presets: {
      daily: ["deepseek-chat", "deepseek-flash"],
      deep: ["deepseek-reasoner", "deepseek-v4-pro", "deepseek-chat"],
    },
    note: "可分别选择日常对话模型和深度推理模型。",
  }),
  qwen: provider("qwen", "china", {
    name: "阿里云百炼 · 通义千问", shortName: "通义千问",
    defaultUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
    guide: "https://bailian.console.aliyun.com/?apiKey=1",
    pricing: "https://help.aliyun.com/zh/model-studio/billing",
    presets: {
      daily: ["qwen3.6-flash", "qwen3.6-plus", "qwen-plus", "qwen-turbo"],
      deep: ["qwen3.7-max", "qwen-max", "qwen3.6-plus"],
    },
    note: "使用区域或业务空间专属接口时，请填写控制台给出的兼容端点。",
  }),
  zhipu: provider("zhipu", "china", {
    name: "智谱 AI · GLM", shortName: "智谱 GLM",
    defaultUrl: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    guide: "https://open.bigmodel.cn/usercenter/proj-mgmt/apikeys",
    pricing: "https://open.bigmodel.cn/pricing",
    presets: {
      daily: ["glm-4.7-flash", "glm-4.5-flash", "glm-5.2"],
      deep: ["glm-5.3", "glm-5.2", "glm-4.7-flash"],
    },
    note: "使用 Z.ai 国际站密钥时，请填写账号对应的区域端点。",
  }),
  moonshot: provider("moonshot", "china", {
    name: "月之暗面 · Kimi", shortName: "Kimi",
    defaultUrl: "https://api.moonshot.cn/v1/chat/completions",
    guide: "https://platform.moonshot.cn/console/api-keys",
    pricing: "https://platform.moonshot.cn/docs/pricing/chat",
    presets: {
      daily: ["kimi-k2.6", "kimi-k3"],
      deep: ["kimi-k3.1-pro", "kimi-k3", "kimi-k2.7-code"],
    },
    note: "Moonshot 国际站账号可在区域端点中填写对应的 .ai 接口。",
  }),
  minimax: provider("minimax", "china", {
    name: "MiniMax · 稀宇", shortName: "MiniMax",
    defaultUrl: "https://api.minimax.io/v1/chat/completions",
    guide: "https://platform.minimax.io/user-center/basic-information/interface-key",
    pricing: "https://platform.minimax.io/document/Price",
    presets: {
      daily: ["MiniMax-M3.1-Flash", "MiniMax-M2.5-highspeed"],
      deep: ["MiniMax-M3", "MiniMax-M2.7", "MiniMax-M3.1-Flash"],
    },
    reasoningEfforts: standardEfforts,
    note: "中国站账号可在区域端点中填写对应的国内接口。",
  }),
  siliconflow: provider("siliconflow", "gateway", {
    name: "硅基流动 · SiliconFlow", shortName: "硅基流动",
    defaultUrl: "https://api.siliconflow.cn/v1/chat/completions",
    guide: "https://cloud.siliconflow.cn/account/ak",
    pricing: "https://siliconflow.cn/pricing",
    presets: {
      daily: ["deepseek-ai/DeepSeek-V4-Flash", "Qwen/Qwen3-32B", "ZhipuAI/GLM-5.3-Flash"],
      deep: ["deepseek-ai/DeepSeek-V4-Pro", "deepseek-ai/DeepSeek-R1", "Qwen/Qwen3-32B"],
    },
    note: "从模型广场复制完整 ID，保留提供方名称和斜线。",
  }),
  openrouter: provider("openrouter", "gateway", {
    name: "OpenRouter · 全球聚合", shortName: "OpenRouter",
    defaultUrl: "https://openrouter.ai/api/v1/chat/completions",
    guide: "https://openrouter.ai/keys",
    pricing: "https://openrouter.ai/models",
    presets: {
      daily: ["openrouter/free", "openai/gpt-6-luna", "deepseek/deepseek-v4.1-flash", "z-ai/glm-5.3-flash"],
      deep: ["anthropic/claude-sonnet-5-5", "google/gemini-4-carbon", "openai/gpt-6.2-sol", "deepseek/deepseek-v4.1-flash"],
    },
    reasoningEfforts: standardEfforts,
    note: "可填写带 :free 后缀的可用模型，或选择 openrouter/free。",
  }),
  groq: provider("groq", "gateway", {
    name: "Groq · 极速推理", shortName: "Groq",
    defaultUrl: "https://api.groq.com/openai/v1/chat/completions",
    guide: "https://console.groq.com/keys",
    pricing: "https://groq.com/pricing/",
    presets: {
      daily: ["llama-3.1-8b-instant", "llama-3.3-70b-versatile", "openai/gpt-oss-20b"],
      deep: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "llama-3.3-70b-versatile"],
    },
    reasoningEfforts: standardEfforts,
    note: "可在 Groq 控制台核对当前项目开放的快速推理模型。",
  }),
  custom: provider("custom", "gateway", {
    name: "自定义 OpenAI 兼容服务（中转 / OneAPI / NewAPI）", shortName: "自定义接口",
    defaultUrl: "",
    guide: "",
    pricing: "",
    requireCustomUrl: true,
    presets: {
      daily: ["gpt-6-luna", "deepseek-chat", "qwen-plus", "claude-sonnet-5-5"],
      deep: ["gpt-6.2-sol", "deepseek-reasoner", "claude-opus-5-5", "gemini-4-carbon"],
    },
    reasoningEfforts: extendedEfforts,
    note: "使用网关签发的密钥，并核对网关开放的模型 ID。",
  }),
};
export const AI_PROVIDER_ORDER = Object.keys(AI_MODEL_OPTIONS);

// Validate user-supplied URLs before using a resolved endpoint for network I/O.
export function providerEndpoint(provider, baseUrl, model) {
  const info = AI_MODEL_OPTIONS[provider];
  const base = baseUrl || info.defaultUrl;
  let protocol = info.protocol;
  if (!base) return { protocol, url: "" };
  const endpoint = new URL(base);
  let path = endpoint.pathname.replace(/\/+$/, "");
  if (provider === "custom" && path.endsWith("/responses")) protocol = "openai-responses";
  switch (protocol) {
    case "openai-chat":
      if (!path.endsWith("/chat/completions")) path += "/chat/completions";
      break;
    case "openai-responses":
      if (!path.endsWith("/responses")) path += "/responses";
      break;
    case "anthropic-messages":
      if (!path.endsWith("/messages")) path += path.endsWith("/v1") ? "/messages" : "/v1/messages";
      break;
    case "gemini-generate":
      if (!path.endsWith(":generateContent")) path += "/models/" + encodeURIComponent(model) + ":generateContent";
      break;
  }
  endpoint.pathname = path;
  return { protocol, url: endpoint.href };
}