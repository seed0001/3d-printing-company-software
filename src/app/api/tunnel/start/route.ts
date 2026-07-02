import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { startTunnel } from "@/lib/tunnel/manager";

export async function POST() {
  await requireAdmin();

  try {
    const { url } = await startTunnel(3000);
    return NextResponse.json({ running: true, url });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to start tunnel" },
      { status: 502 }
    );
  }
}
