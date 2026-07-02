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

export async function getRevenueByDay(days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const payments = await prisma.payment.findMany({
    where: { paidAt: { gte: since } },
    select: { amount: true, paidAt: true },
  });

  const byDay = new Map<string, number>();
  for (const p of payments) {
    const key = dayKey(p.paidAt);
    byDay.set(key, (byDay.get(key) ?? 0) + p.amount);
  }

  return lastNDays(days).map((date) => ({ date, revenue: Math.round((byDay.get(date) ?? 0) * 100) / 100 }));
}

export async function getOrdersByStatus() {
  const groups = await prisma.order.groupBy({ by: ["status"], _count: true });
  return groups.map((g) => ({ status: g.status, count: g._count }));
}

export async function getMaterialCostByDay(days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const logs = await prisma.materialUsageLog.findMany({
    where: { createdAt: { gte: since } },
    include: { material: { select: { costPerKg: true } } },
  });

  const byDay = new Map<string, number>();
  for (const log of logs) {
    const key = dayKey(log.createdAt);
    const cost = (log.gramsUsed / 1000) * log.material.costPerKg;
    byDay.set(key, (byDay.get(key) ?? 0) + cost);
  }

  return lastNDays(days).map((date) => ({ date, cost: Math.round((byDay.get(date) ?? 0) * 100) / 100 }));
}

export async function getTopCustomers(limit = 5) {
  const invoices = await prisma.invoice.findMany({
    where: { status: "PAID" },
    include: { order: { include: { customer: { select: { id: true, name: true } } } } },
  });

  const byCustomer = new Map<string, { name: string; total: number }>();
  for (const inv of invoices) {
    const c = inv.order.customer;
    const existing = byCustomer.get(c.id) ?? { name: c.name, total: 0 };
    existing.total += inv.total;
    byCustomer.set(c.id, existing);
  }

  return [...byCustomer.values()].sort((a, b) => b.total - a.total).slice(0, limit);
}

export async function getPrinterUtilization() {
  const printers = await prisma.printer.findMany({
    include: { _count: { select: { jobs: true } }, jobs: { where: { status: "COMPLETED" } } },
  });

  return printers.map((p) => ({
    name: p.name,
    totalJobs: p._count.jobs,
    completedJobs: p.jobs.length,
  }));
}
