import "server-only";
import { prisma } from "@/lib/prisma";
import { getAIConfig } from "@/lib/ai/config";
import { tryGetEmbedding, cosineSimilarity } from "@/lib/ai/embeddings";
import type { MemoryKind } from "@/generated/prisma/client";

export async function addMemory(kind: MemoryKind, content: string, importance = 1) {
  const config = await getAIConfig();
  const embedding = await tryGetEmbedding(content, config.openRouterApiKey);

  return prisma.agentMemory.create({
    data: {
      kind,
      content,
      importance,
      embedding: embedding ? JSON.stringify(embedding) : null,
    },
  });
}

export async function listMemories(kind?: MemoryKind) {
  return prisma.agentMemory.findMany({
    where: kind ? { kind } : undefined,
    orderBy: { createdAt: "desc" },
  });
}

export async function deleteMemory(id: string) {
  return prisma.agentMemory.delete({ where: { id } });
}

export async function searchMemories(query: string, kind?: MemoryKind, limit = 5) {
  const config = await getAIConfig();
  const memories = await listMemories(kind);
  if (memories.length === 0) return [];

  const queryEmbedding = await tryGetEmbedding(query, config.openRouterApiKey);
  const lowerQuery = query.toLowerCase();

  const scored = memories.map((m) => {
    let score = 0;
    if (queryEmbedding && m.embedding) {
      score = cosineSimilarity(queryEmbedding, JSON.parse(m.embedding));
    } else {
      score = m.content.toLowerCase().includes(lowerQuery) ? 0.5 : 0;
    }
    return { memory: m, score };
  });

  return scored
    .filter((s) => s.score > 0.15)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => ({ ...s.memory, score: s.score }));
}

export async function getUserProfile(userId: string) {
  return prisma.userProfileMemory.findUnique({ where: { userId } });
}

export async function upsertUserProfile(userId: string, content: string) {
  return prisma.userProfileMemory.upsert({
    where: { userId },
    update: { content },
    create: { userId, content },
  });
}

export async function getBusinessProfile() {
  return prisma.businessProfileMemory.findUnique({ where: { id: "singleton" } });
}

export async function upsertBusinessProfile(content: string) {
  return prisma.businessProfileMemory.upsert({
    where: { id: "singleton" },
    update: { content },
    create: { id: "singleton", content },
  });
}
