import "server-only";

type ModelPricing = { promptPerToken: number; completionPerToken: number };

const cache = new Map<string, { pricing: ModelPricing | null; fetchedAt: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes — pricing doesn't change minute to minute

export async function getModelPricing(modelId: string, apiKey: string): Promise<ModelPricing | null> {
  const cached = cache.get(modelId);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.pricing;
  }

  try {
    const res = await fetch(`https://openrouter.ai/api/v1/models/${modelId}/endpoints`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = await res.json();
    const pricing = data?.data?.endpoints?.[0]?.pricing;
    const result: ModelPricing | null = pricing
      ? { promptPerToken: Number(pricing.prompt), completionPerToken: Number(pricing.completion) }
      : null;
    cache.set(modelId, { pricing: result, fetchedAt: Date.now() });
    return result;
  } catch {
    // Fall back to the general model list, which also carries pricing.
    try {
      const res = await fetch("https://openrouter.ai/api/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      const data = await res.json();
      const model = (data?.data ?? []).find((m: { id: string }) => m.id === modelId);
      const result: ModelPricing | null = model?.pricing
        ? { promptPerToken: Number(model.pricing.prompt), completionPerToken: Number(model.pricing.completion) }
        : null;
      cache.set(modelId, { pricing: result, fetchedAt: Date.now() });
      return result;
    } catch {
      cache.set(modelId, { pricing: null, fetchedAt: Date.now() });
      return null;
    }
  }
}

export function estimateCost(
  pricing: ModelPricing | null,
  promptTokens: number,
  completionTokens: number
): number | null {
  if (!pricing) return null;
  return promptTokens * pricing.promptPerToken + completionTokens * pricing.completionPerToken;
}

// Fish Audio: $15.00 / million UTF-8 bytes for paid models, $0 for the "-free" tier.
// (docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits)
export function estimateTTSCost(model: string, byteCount: number): number {
  if (model.endsWith("-free")) return 0;
  return (byteCount / 1_000_000) * 15;
}
