import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-helpers";
import { runAgentTurn } from "@/lib/ai/agent-runner";

export async function POST(req: Request) {
  const user = await requireUser();
  const body = await req.json();
  const { messages } = body as {
    messages: { role: "user" | "assistant"; content: string }[];
  };

  try {
    const result = await runAgentTurn({
      messages,
      actingUserId: user.id,
      actingUserName: user.name ?? "there",
      actingUserRole: user.role,
    });
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "AI assistant request failed";
    const status = message.includes("not configured") || message.includes("No OpenRouter API key") ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
