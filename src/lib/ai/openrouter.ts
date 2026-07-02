import OpenAI from "openai";

export function getOpenRouterClient(apiKey: string) {
  if (!apiKey) {
    throw new Error(
      "No OpenRouter API key is configured. Add one in Settings > AI Assistant."
    );
  }

  return new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "3D Print Everything",
    },
  });
}
