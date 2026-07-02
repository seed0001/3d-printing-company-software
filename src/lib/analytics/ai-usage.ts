import "server-only";
import { prisma } from "@/lib/prisma";

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

function lastNDays(n: number) {
  const days: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    days.push(dayKey(d));
  }
  return days;
}

export async function getTokenUsageByDay(days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const logs = await prisma.aIUsageLog.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true, promptTokens: true, completionTokens: true },
  });

  const byDay = new Map<string, { prompt: number; completion: number }>();
  for (const log of logs) {
    const key = dayKey(log.createdAt);
    const existing = byDay.get(key) ?? { prompt: 0, completion: 0 };
    existing.prompt += log.promptTokens;
    existing.completion += log.completionTokens;
    byDay.set(key, existing);
  }

  return lastNDays(days).map((date) => ({
    date,
    prompt: byDay.get(date)?.prompt ?? 0,
    completion: byDay.get(date)?.completion ?? 0,
  }));
}

export async function getCostByDay(days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const [llmLogs, ttsLogs] = await Promise.all([
    prisma.aIUsageLog.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, estimatedCostUsd: true },
    }),
    prisma.tTSUsageLog.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, estimatedCostUsd: true },
    }),
  ]);

  const byDay = new Map<string, number>();
  for (const log of [...llmLogs, ...ttsLogs]) {
    const key = dayKey(log.createdAt);
    byDay.set(key, (byDay.get(key) ?? 0) + (log.estimatedCostUsd ?? 0));
  }

  return lastNDays(days).map((date) => ({ date, cost: Math.round((byDay.get(date) ?? 0) * 10000) / 10000 }));
}

export async function getCostByModel() {
  const groups = await prisma.aIUsageLog.groupBy({
    by: ["model"],
    _sum: { estimatedCostUsd: true, totalTokens: true },
    _count: true,
  });
  return groups
    .map((g) => ({
      model: g.model,
      cost: g._sum.estimatedCostUsd ?? 0,
      tokens: g._sum.totalTokens ?? 0,
      calls: g._count,
    }))
    .sort((a, b) => b.cost - a.cost);
}

export async function getCostByPurpose() {
  const groups = await prisma.aIUsageLog.groupBy({
    by: ["purpose"],
    _sum: { estimatedCostUsd: true, totalTokens: true },
    _count: true,
  });
  return groups.map((g) => ({
    purpose: g.purpose,
    cost: g._sum.estimatedCostUsd ?? 0,
    tokens: g._sum.totalTokens ?? 0,
    calls: g._count,
  }));
}

export async function getTTSUsageSummary() {
  const agg = await prisma.tTSUsageLog.aggregate({
    _sum: { byteCount: true, estimatedCostUsd: true },
    _count: true,
  });
  return {
    totalBytes: agg._sum.byteCount ?? 0,
    totalCost: agg._sum.estimatedCostUsd ?? 0,
    calls: agg._count,
  };
}

export async function getTotalEstimatedSpend(days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const [llm, tts] = await Promise.all([
    prisma.aIUsageLog.aggregate({ where: { createdAt: { gte: since } }, _sum: { estimatedCostUsd: true } }),
    prisma.tTSUsageLog.aggregate({ where: { createdAt: { gte: since } }, _sum: { estimatedCostUsd: true } }),
  ]);

  return (llm._sum.estimatedCostUsd ?? 0) + (tts._sum.estimatedCostUsd ?? 0);
}
