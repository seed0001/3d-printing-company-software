// Standalone long-running worker: polls the running Next.js server on an interval and asks it
// to run an autonomous business check. Runs as its own OS process, completely separate from the
// web server — the interactive chat assistant keeps working normally regardless of this process.
//
// Start it with: npm run background-agent
// (run this in its own terminal / as a Windows service / via Task Scheduler, alongside `npm run start`)
import "dotenv/config";

const BASE_URL = process.env.BACKGROUND_AGENT_BASE_URL || "http://localhost:3000";
const SECRET = process.env.INTERNAL_API_SECRET;
const POLL_MINUTES = Number(process.env.BACKGROUND_AGENT_POLL_MINUTES || 10);

if (!SECRET) {
  console.error("INTERNAL_API_SECRET is not set in .env — the background agent can't authenticate. Exiting.");
  process.exit(1);
}

async function tick() {
  const timestamp = new Date().toISOString();
  try {
    const res = await fetch(`${BASE_URL}/api/assistant/background-run`, {
      method: "POST",
      headers: { "x-internal-secret": SECRET!, "Content-Type": "application/json" },
    });
    const data = await res.json();

    if (!res.ok) {
      console.error(`[${timestamp}] background-run failed (${res.status}):`, data.error ?? data);
      return;
    }
    if (data.skipped) {
      console.log(`[${timestamp}] skipped: ${data.reason}`);
      return;
    }
    console.log(`[${timestamp}] ran — reply: ${data.reply}`);
    if (data.actions?.length) {
      console.log(`  actions taken: ${data.actions.map((a: { tool: string }) => a.tool).join(", ")}`);
    }
  } catch (e) {
    console.error(`[${timestamp}] failed to reach ${BASE_URL}:`, e instanceof Error ? e.message : e);
  }
}

console.log(
  `Background agent worker started. Polling ${BASE_URL} every ${POLL_MINUTES} minute(s). ` +
    `Actual run cadence is controlled by the interval set in Settings > Background Agent.`
);

tick();
setInterval(tick, POLL_MINUTES * 60_000);
