export type ModelOption = {
  id: string;
  label: string;
};

// Curated "best of the best" options available through OpenRouter's unified API.
// OpenRouter model slugs shift as providers ship new versions, so the assistant UI
// also accepts a custom slug typed in directly — this list is just a convenient default.
export const CURATED_MODELS: ModelOption[] = [
  { id: "anthropic/claude-opus-4.1", label: "Claude Opus 4.1 (Anthropic)" },
  { id: "anthropic/claude-sonnet-4.5", label: "Claude Sonnet 4.5 (Anthropic)" },
  { id: "openai/gpt-5.1", label: "GPT-5.1 (OpenAI)" },
  { id: "openai/gpt-5-mini", label: "GPT-5 Mini (OpenAI, faster/cheaper)" },
  { id: "x-ai/grok-4", label: "Grok 4 (xAI)" },
  { id: "google/gemini-3-pro", label: "Gemini 3 Pro (Google)" },
];

export const DEFAULT_MODEL = CURATED_MODELS[0].id;

// Fish Audio TTS models (the "model" request header value). Like the LLM list above,
// this drifts as Fish Audio ships new models — the settings UI also accepts a custom slug.
export const CURATED_TTS_MODELS: ModelOption[] = [
  { id: "s2.1-pro", label: "S2.1 Pro (recommended, best quality/latency)" },
  { id: "s2.1-pro-free", label: "S2.1 Pro — Free tier (no TTFA/latency guarantees)" },
  { id: "s2-pro", label: "S2 Pro (previous generation)" },
  { id: "s1", label: "S1 (oldest, supports parenthesis emotion tags)" },
];

export const DEFAULT_TTS_MODEL = CURATED_TTS_MODELS[0].id;
