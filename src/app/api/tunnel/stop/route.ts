import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { stopTunnel } from "@/lib/tunnel/manager";

export async function POST() {
  await requireAdmin();
  await stopTunnel();
  return NextResponse.json({ running: false });
}
