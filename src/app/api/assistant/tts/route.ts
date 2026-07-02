import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-helpers";
import { getAIConfig } from "@/lib/ai/config";
import { estimateTTSCost } from "@/lib/ai/pricing";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const user = await requireUser();

  const config = await getAIConfig();
  if (!config.fishAudioApiKey) {
    return NextResponse.json(
      { error: "No Fish Audio API key is configured. Add one in Settings > AI Assistant." },
      { status: 400 }
    );
  }

  const { text } = (await req.json()) as { text: string };
  if (!text?.trim()) {
    return NextResponse.json({ error: "No text provided" }, { status: 400 });
  }

  const fishResponse = await fetch("https://api.fish.audio/v1/tts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.fishAudioApiKey}`,
      "Content-Type": "application/json",
      model: config.fishAudioModel,
    },
    body: JSON.stringify({
      text,
      reference_id: config.fishAudioVoiceId || undefined,
      format: "mp3",
    }),
  });

  if (!fishResponse.ok || !fishResponse.body) {
    const detail = await fishResponse.text().catch(() => "");
    return NextResponse.json(
      { error: `Fish Audio TTS request failed (${fishResponse.status}): ${detail}` },
      { status: 502 }
    );
  }

  const byteCount = Buffer.byteLength(text, "utf-8");
  prisma.tTSUsageLog
    .create({
      data: {
        model: config.fishAudioModel,
        byteCount,
        estimatedCostUsd: estimateTTSCost(config.fishAudioModel, byteCount),
        userId: user.id,
      },
    })
    .catch(() => {
      // usage logging is best-effort; never let it break voice narration
    });

  return new NextResponse(fishResponse.body, {
    headers: { "Content-Type": "audio/mpeg" },
  });
}
