import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { getAIConfig } from "@/lib/ai/config";
import { getLLMClient } from "@/lib/ai/llm-client";

export async function POST(req: Request) {
  await requireAdmin();

  const { name, traits, statement } = (await req.json()) as {
    name?: string;
    traits?: string;
    statement?: string;
  };

  const config = await getAIConfig();

  let client;
  try {
    client = getLLMClient(config);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "AI assistant is not configured" },
      { status: 400 }
    );
  }

  const prompt = `You are helping write a system persona statement for an AI shop-management assistant.
Agent name: ${name || "(unnamed)"}
Personality traits: ${traits || "(none specified)"}
Current draft statement: ${statement ? `"""${statement}"""` : "(empty — write one from scratch)"}

Rewrite/expand this into a clear, well-written persona statement (2-4 sentences) that will be used as
part of the assistant's system prompt. It should reflect the given name and traits, set expectations for
tone, and stay professional and useful for a real 3D printing shop's staff. Reply with ONLY the statement
text, no preamble, no quotes, no markdown.`;

  let completion;
  try {
    completion = await client.chat.completions.create({
      model: config.activeModel,
      messages: [{ role: "user", content: prompt }],
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "OpenRouter request failed" },
      { status: 502 }
    );
  }

  const enhanced = completion.choices[0]?.message?.content?.trim() ?? "";
  return NextResponse.json({ statement: enhanced });
}
