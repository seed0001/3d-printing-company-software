import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";

export async function POST(req: Request) {
  await requireAdmin();

  const { apiKey } = (await req.json()) as { apiKey?: string };
  if (!apiKey) {
    return NextResponse.json({ error: "Provide a Fish Audio API key first." }, { status: 400 });
  }

  const res = await fetch("https://api.fish.audio/model?self=true&page_size=100", {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return NextResponse.json(
      { error: `Fish Audio rejected the request (${res.status}): ${detail || "check your API key"}` },
      { status: 502 }
    );
  }

  const data = await res.json();
  const voices = (data.items ?? []).map((v: any) => ({ id: v._id ?? v.id, title: v.title ?? v.name ?? v.id }));

  return NextResponse.json({ voices });
}
