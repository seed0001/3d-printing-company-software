import "server-only";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs/promises";
import { prisma } from "@/lib/prisma";

// This lives in the Next.js server's own process memory, so it only tracks a tunnel
// this app itself started — it has no visibility into (and won't touch) any other
// cloudflared processes that might already be running on the machine.
let tunnelProcess: ChildProcess | null = null;
let tunnelUrl: string | null = null;

const URL_PATTERN = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/;

const CANDIDATE_PATHS = [
  process.env.CLOUDFLARED_PATH,
  "C:\\Program Files (x86)\\cloudflared\\cloudflared.exe",
  "C:\\Program Files\\cloudflared\\cloudflared.exe",
].filter(Boolean) as string[];

let resolvedPath: string | null = null;

async function resolveCloudflaredPath(): Promise<string> {
  if (resolvedPath) return resolvedPath;
  for (const candidate of CANDIDATE_PATHS) {
    try {
      await fs.access(candidate);
      resolvedPath = candidate;
      return candidate;
    } catch {
      // try next
    }
  }
  // Fall back to PATH resolution (no shell wrapper — spawn resolves .exe files on
  // Windows PATH directly) for installs in other locations.
  return "cloudflared";
}

export function getTunnelStatus() {
  return {
    running: tunnelProcess !== null && !tunnelProcess.killed,
    url: tunnelUrl,
  };
}

export async function startTunnel(port = 3000): Promise<{ url: string }> {
  if (tunnelProcess && !tunnelProcess.killed) {
    if (tunnelUrl) return { url: tunnelUrl };
    throw new Error("A tunnel is already starting — wait a moment and check status.");
  }

  const binary = await resolveCloudflaredPath();

  return new Promise((resolve, reject) => {
    // Deliberately no `shell: true` — on Windows that spawns cmd.exe as a wrapper around
    // cloudflared, so killing our process handle later would leave the real process orphaned.
    const proc = spawn(binary, ["tunnel", "--url", `http://localhost:${port}`]);
    tunnelProcess = proc;
    tunnelUrl = null;

    const timeout = setTimeout(() => {
      cleanupOnFailure();
      reject(new Error("Timed out waiting for cloudflared to report a tunnel URL."));
    }, 30_000);

    function handleOutput(chunk: Buffer) {
      const text = chunk.toString();
      const match = text.match(URL_PATTERN);
      if (match && !tunnelUrl) {
        tunnelUrl = match[0];
        clearTimeout(timeout);
        prisma.settings
          .upsert({
            where: { id: "singleton" },
            update: { cloudflareTunnelEnabled: true, cloudflareTunnelUrl: tunnelUrl },
            create: { id: "singleton", cloudflareTunnelEnabled: true, cloudflareTunnelUrl: tunnelUrl },
          })
          .catch(() => {});
        resolve({ url: tunnelUrl });
      }
    }

    function cleanupOnFailure() {
      tunnelProcess = null;
      tunnelUrl = null;
    }

    proc.stdout?.on("data", handleOutput);
    proc.stderr?.on("data", handleOutput); // cloudflared logs its startup banner to stderr

    proc.on("error", (err) => {
      clearTimeout(timeout);
      cleanupOnFailure();
      reject(new Error(`Failed to start cloudflared: ${err.message}. Is it installed and on PATH?`));
    });

    proc.on("exit", (code) => {
      clearTimeout(timeout);
      const wasStarting = !tunnelUrl;
      cleanupOnFailure();
      if (wasStarting) {
        reject(new Error(`cloudflared exited before a tunnel URL was assigned (code ${code}).`));
      }
    });
  });
}

export async function stopTunnel(): Promise<void> {
  if (tunnelProcess && !tunnelProcess.killed) {
    tunnelProcess.kill();
  }
  tunnelProcess = null;
  tunnelUrl = null;

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: { cloudflareTunnelEnabled: false, cloudflareTunnelUrl: null },
    create: { id: "singleton", cloudflareTunnelEnabled: false, cloudflareTunnelUrl: null },
  });
}
