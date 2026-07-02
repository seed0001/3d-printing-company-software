import "server-only";
import { prisma } from "@/lib/prisma";
import { DEFAULT_THEME_TOKENS } from "@/lib/theme/tokens";

export async function listThemes() {
  return prisma.colorTheme.findMany({ orderBy: { createdAt: "asc" } });
}

const DEFAULT_THEME_ID = "default";

export async function getActiveTheme() {
  // orderBy makes this deterministic even if more than one row is ever marked active —
  // activateTheme() below prevents that in normal operation, this is just a safety net.
  const active = await prisma.colorTheme.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: "desc" },
  });
  if (active) return active;

  // No theme saved yet — seed a default one and activate it so the app always has an active theme.
  // Uses a fixed id + upsert so concurrent requests racing here can't create duplicates.
  return prisma.colorTheme.upsert({
    where: { id: DEFAULT_THEME_ID },
    update: {},
    create: {
      id: DEFAULT_THEME_ID,
      name: "Default",
      tokens: JSON.stringify(DEFAULT_THEME_TOKENS),
      isActive: true,
    },
  });
}

export async function createTheme(name: string, tokens: Record<string, string>) {
  return prisma.colorTheme.create({ data: { name, tokens: JSON.stringify(tokens) } });
}

export async function updateTheme(id: string, name: string, tokens: Record<string, string>) {
  return prisma.colorTheme.update({ where: { id }, data: { name, tokens: JSON.stringify(tokens) } });
}

export async function activateTheme(id: string) {
  await prisma.$transaction([
    prisma.colorTheme.updateMany({ data: { isActive: false }, where: { isActive: true } }),
    prisma.colorTheme.update({ where: { id }, data: { isActive: true } }),
  ]);
}

export async function deleteTheme(id: string) {
  const theme = await prisma.colorTheme.findUniqueOrThrow({ where: { id } });
  await prisma.colorTheme.delete({ where: { id } });

  if (theme.isActive) {
    const fallback = await prisma.colorTheme.findFirst({ orderBy: { createdAt: "asc" } });
    if (fallback) {
      await prisma.colorTheme.update({ where: { id: fallback.id }, data: { isActive: true } });
    }
  }
}
