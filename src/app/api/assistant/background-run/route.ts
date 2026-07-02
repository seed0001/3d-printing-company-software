import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runAgentTurn } from "@/lib/ai/agent-runner";

const BACKGROUND_PROMPT = `This is an automated periodic business check (no human is present right now). Call
get_operational_alerts and review the results: materials at/below reorder threshold, orders stuck in the same
status for a while, and unpaid invoices aging past 14 days. You have your full normal toolset — if something
has an obvious, low-risk fix (e.g. a printer left marked PRINTING with no active job, a job that clearly
finished and should be marked complete), go ahead and handle it. For anything that needs a judgment call a
human should make (reordering material, chasing a customer for payment, cancelling something), record it as
an EPISODIC or LONG_TERM memory with specific numbers/IDs instead of guessing. If everything looks fine, say
so briefly.`;

export async function POST(req: Request) {
  const secret = req.headers.get("x-internal-secret");
  if (!secret || secret !== process.env.INTERNAL_API_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  if (!settings?.backgroundAgentEnabled) {
    return NextResponse.json({ skipped: true, reason: "Background agent is disabled in Settings." });
  }

  // The worker script polls frequently; the actual cadence is controlled here from Settings
  // so changing the interval takes effect immediately without restarting the script.
  if (settings.backgroundAgentLastRunAt) {
    const dueAt = new Date(
      settings.backgroundAgentLastRunAt.getTime() + settings.backgroundAgentIntervalMinutes * 60_000
    );
    if (dueAt > new Date()) {
      return NextResponse.json({ skipped: true, reason: `Not due until ${dueAt.toISOString()}` });
    }
  }

  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" } });
  if (!admin) {
    return NextResponse.json({ skipped: true, reason: "No admin user exists to run as." });
  }

  try {
    const result = await runAgentTurn({
      messages: [{ role: "user", content: BACKGROUND_PROMPT }],
      actingUserId: admin.id,
      actingUserName: admin.name,
      actingUserRole: admin.role,
      isBackgroundRun: true,
    });

    await prisma.settings.update({
      where: { id: "singleton" },
      data: { backgroundAgentLastRunAt: new Date(), backgroundAgentLastSummary: result.reply },
    });

    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Background agent run failed";
    await prisma.settings.update({
      where: { id: "singleton" },
      data: { backgroundAgentLastRunAt: new Date(), backgroundAgentLastSummary: `Error: ${message}` },
    });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
