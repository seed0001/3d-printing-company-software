import OpenAI from "openai";

export type LLMProviderConfig = {
  aiProvider: string;
  openRouterApiKey: string;
  ollamaBaseUrl: string;
};

// Returns a client for whichever provider is configured, plus the model id that should be
// used with it — the two are coupled since an OpenRouter slug and an Ollama tag aren't
// interchangeable.
export function getLLMClient(config: LLMProviderConfig) {
  if (config.aiProvider === "ollama") {
    if (!config.ollamaBaseUrl) {
      throw new Error("No Ollama base URL is configured. Add one in Settings > AI Assistant.");
    }
    return new OpenAI({
      apiKey: "ollama", // required by the SDK, ignored by Ollama
      baseURL: `${config.ollamaBaseUrl.replace(/\/$/, "")}/v1`,
    });
  }

  if (!config.openRouterApiKey) {
    throw new Error("No OpenRouter API key is configured. Add one in Settings > AI Assistant.");
  }
  return new OpenAI({
    apiKey: config.openRouterApiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "3D Print Everything",
    },
  });
}
