"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";

export async function updateSettings(formData: FormData) {
  await requireAdmin();
  const ratePerGram = Number(formData.get("ratePerGram"));
  const ratePerHour = Number(formData.get("ratePerHour"));
  const taxRatePercent = Number(formData.get("taxRatePercent"));

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: { ratePerGram, ratePerHour, taxRatePercent },
    create: { id: "singleton", ratePerGram, ratePerHour, taxRatePercent },
  });

  revalidatePath("/settings");
}

export async function updateAISettings(formData: FormData) {
  await requireAdmin();

  const aiProvider = (formData.get("aiProvider") as string) || "openrouter";
  const openRouterApiKey = (formData.get("openRouterApiKey") as string)?.trim() || null;
  const aiModel = (formData.get("aiModel") as string)?.trim() || null;
  const ollamaBaseUrl = (formData.get("ollamaBaseUrl") as string)?.trim() || null;
  const ollamaModel = (formData.get("ollamaModel") as string)?.trim() || null;
  const fishAudioApiKey = (formData.get("fishAudioApiKey") as string)?.trim() || null;
  const fishAudioModel = (formData.get("fishAudioModel") as string)?.trim() || null;
  const fishAudioVoiceId = (formData.get("fishAudioVoiceId") as string)?.trim() || null;

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: {
      aiProvider,
      openRouterApiKey,
      aiModel,
      ollamaBaseUrl,
      ollamaModel,
      fishAudioApiKey,
      fishAudioModel,
      fishAudioVoiceId,
    },
    create: {
      id: "singleton",
      aiProvider,
      openRouterApiKey,
      aiModel,
      ollamaBaseUrl,
      ollamaModel,
      fishAudioApiKey,
      fishAudioModel,
      fishAudioVoiceId,
    },
  });

  revalidatePath("/settings");
}

export async function updateProjectsSettings(formData: FormData) {
  await requireAdmin();
  const autonomousProjectWrites = formData.get("autonomousProjectWrites") === "on";

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: { autonomousProjectWrites },
    create: { id: "singleton", autonomousProjectWrites },
  });

  revalidatePath("/settings");
}

export async function updateBackgroundAgentSettings(formData: FormData) {
  await requireAdmin();
  const backgroundAgentEnabled = formData.get("backgroundAgentEnabled") === "on";
  const backgroundAgentIntervalMinutes = Math.max(5, Number(formData.get("backgroundAgentIntervalMinutes") || 60));

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: { backgroundAgentEnabled, backgroundAgentIntervalMinutes },
    create: { id: "singleton", backgroundAgentEnabled, backgroundAgentIntervalMinutes },
  });

  revalidatePath("/settings");
}

export async function updatePersonaSettings(formData: FormData) {
  await requireAdmin();

  const agentName = (formData.get("agentName") as string)?.trim() || null;
  const agentTraits = (formData.get("agentTraits") as string)?.trim() || null;
  const agentStatement = (formData.get("agentStatement") as string)?.trim() || null;

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: { agentName, agentTraits, agentStatement },
    create: { id: "singleton", agentName, agentTraits, agentStatement },
  });

  revalidatePath("/settings");
}
