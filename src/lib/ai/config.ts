import "server-only";
import { prisma } from "@/lib/prisma";
import { DEFAULT_MODEL, DEFAULT_TTS_MODEL } from "@/lib/ai/models";

export async function getAIConfig() {
  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });

  const aiProvider = settings?.aiProvider || "openrouter";
  const ollamaBaseUrl = settings?.ollamaBaseUrl || "http://localhost:11434";
  const ollamaModel = settings?.ollamaModel || "";
  const openRouterApiKey = settings?.openRouterApiKey || process.env.OPENROUTER_API_KEY || "";
  const aiModel = settings?.aiModel || DEFAULT_MODEL;

  return {
    aiProvider,
    openRouterApiKey,
    aiModel,
    ollamaBaseUrl,
    ollamaModel,
    // The model id to actually pass to the chat completion call, resolved by provider.
    activeModel: aiProvider === "ollama" ? ollamaModel : aiModel,
    fishAudioApiKey: settings?.fishAudioApiKey || process.env.FISH_AUDIO_API_KEY || "",
    fishAudioModel: settings?.fishAudioModel || DEFAULT_TTS_MODEL,
    fishAudioVoiceId: settings?.fishAudioVoiceId || process.env.FISH_AUDIO_VOICE_ID || "",
    agentName: settings?.agentName || "",
    agentTraits: settings?.agentTraits || "",
    agentStatement: settings?.agentStatement || "",
  };
}
