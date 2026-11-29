const reasoningEfforts = ["auto", "low", "medium", "high", "xhigh", "max"];

// The first model in each list is the default for a new account.
export const AI_MODEL_OPTIONS = {
  openai: {
    presets: {
      daily: [
        "gpt-6-luna", "gpt-6-sol", "gpt-6.1-sol", "gpt-6.2-sol",
        "gpt-6.2-astra", "gpt-5.4-mini", "gpt-4.1-mini",
      ],
      deep: [
        "gpt-6.2-sol", "gpt-6.2-astra", "gpt-6.1-sol",
        "gpt-6.1-terra", "gpt-6-astra", "gpt-5.4",
      ],
    },
    reasoningEfforts,
    supportsFastMode: true,
  },
  ark: {
    presets: {
      daily: [
        "doubao-seed-2-1-lite-260915", "doubao-seed-2-0-lite",
        "doubao-1-5-lite-32k-250115",
      ],
      deep: [
        "doubao-seed-2-1-pro-260915", "doubao-seed-2-0-pro",
        "doubao-1-5-thinking-pro-250415",
      ],
    },
    reasoningEfforts: ["auto", "low", "medium", "high"],
    supportsFastMode: false,
  },
};
