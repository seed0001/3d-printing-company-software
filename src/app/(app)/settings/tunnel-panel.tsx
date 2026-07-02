"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Copy } from "lucide-react";

export function TunnelPanel() {
  const [running, setRunning] = useState<boolean | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshStatus() {
    try {
      const res = await fetch("/api/tunnel/status");
      const data = await res.json();
      setRunning(data.running);
      setUrl(data.url);
    } catch {
      setRunning(false);
    }
  }

  useEffect(() => {
    refreshStatus();
  }, []);

  async function start() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tunnel/start", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to start tunnel");
        setRunning(false);
        return;
      }
      setRunning(true);
      setUrl(data.url);
    } catch {
      setError("Failed to reach the server.");
    } finally {
      setLoading(false);
    }
  }

  async function stop() {
    setLoading(true);
    setError(null);
    try {
      await fetch("/api/tunnel/stop", { method: "POST" });
      setRunning(false);
      setUrl(null);
    } catch {
      setError("Failed to reach the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Badge variant={running ? "default" : "secondary"}>
          {running === null ? "Checking..." : running ? "Running" : "Stopped"}
        </Badge>
        {running ? (
          <Button type="button" size="sm" variant="outline" onClick={stop} disabled={loading}>
            {loading ? "Stopping..." : "Turn Off"}
          </Button>
        ) : (
          <Button type="button" size="sm" onClick={start} disabled={loading || running === null}>
            {loading ? "Starting..." : "Turn On"}
          </Button>
        )}
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {url && (
        <div className="flex items-center gap-2">
          <Input readOnly value={url} className="font-mono text-xs" />
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={() => navigator.clipboard.writeText(url)}
            title="Copy"
          >
            <Copy className="size-4" />
          </Button>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        This is a free Cloudflare quick tunnel — the address changes every time you turn it back on, and
        there's no uptime guarantee. Anyone with the link only reaches the login screen without valid
        credentials.
      </p>
    </div>
  );
}
