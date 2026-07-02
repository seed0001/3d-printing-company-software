import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";

export async function POST(req: Request) {
  await requireAdmin();

  const { apiKey } = (await req.json()) as { apiKey?: string };
  if (!apiKey) {
    return NextResponse.json({ error: "Enter your OpenRouter API key first." }, { status: 400 });
  }

  const res = await fetch("https://openrouter.ai/api/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return NextResponse.json(
      { error: `OpenRouter rejected the request (${res.status}): ${detail || "check your API key"}` },
      { status: 502 }
    );
  }

  const data = await res.json();
  const models = (data.data ?? [])
    .map((m: any) => ({ id: m.id, name: m.name ?? m.id }))
    .sort((a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id));

  return NextResponse.json({ models });
}
