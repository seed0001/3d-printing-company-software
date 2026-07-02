import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";

export async function POST(req: Request) {
  await requireAdmin();

  const { baseUrl } = (await req.json()) as { baseUrl?: string };
  if (!baseUrl) {
    return NextResponse.json({ error: "Enter the Ollama base URL first." }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(`${baseUrl.replace(/\/$/, "")}/api/tags`);
  } catch {
    return NextResponse.json(
      { error: `Couldn't reach Ollama at ${baseUrl} — make sure it's running on this machine.` },
      { status: 502 }
    );
  }

  if (!res.ok) {
    return NextResponse.json({ error: `Ollama returned an error (${res.status}).` }, { status: 502 });
  }

  const data = await res.json();
  const models = (data.models ?? []).map((m: { name: string; size?: number }) => ({
    id: m.name,
    name: m.name,
    size: m.size,
  }));

  return NextResponse.json({ models });
}
