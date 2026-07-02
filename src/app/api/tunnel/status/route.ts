import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { getTunnelStatus } from "@/lib/tunnel/manager";

export async function GET() {
  await requireAdmin();
  return NextResponse.json(getTunnelStatus());
}
