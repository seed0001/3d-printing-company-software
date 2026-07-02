import "server-only";
import { getOpenRouterClient } from "@/lib/ai/openrouter";

const EMBEDDING_MODEL = "openai/text-embedding-3-small";

// Embeddings are best-effort: not every OpenRouter key/model combo supports the
// embeddings endpoint. Memories still save without a vector — semantic search just
// falls back to keyword matching for those entries.
export async function tryGetEmbedding(text: string, apiKey: string): Promise<number[] | null> {
  if (!apiKey) return null;
  try {
    const client = getOpenRouterClient(apiKey);
    const res = await client.embeddings.create({ model: EMBEDDING_MODEL, input: text });
    return res.data[0]?.embedding ?? null;
  } catch {
    return null;
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
