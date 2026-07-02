import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";
import { updateSettings, updateProjectsSettings, updateBackgroundAgentSettings } from "./actions";
import { AISettingsForm } from "./ai-settings-form";
import { PersonaForm } from "./persona-form";
import { TunnelPanel } from "./tunnel-panel";
import { DEFAULT_MODEL, DEFAULT_TTS_MODEL } from "@/lib/ai/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SettingsPage() {
  await requireAdmin();
  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });

  return (
    <div className="max-w-6xl space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Default Pricing Rates</CardTitle>
            </CardHeader>
            <CardContent>
              <form action={updateSettings} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="ratePerGram">Rate per gram ($)</Label>
                  <Input
                    id="ratePerGram"
                    name="ratePerGram"
                    type="number"
                    step="0.01"
                    defaultValue={settings?.ratePerGram ?? 0.05}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ratePerHour">Rate per hour ($)</Label>
                  <Input
                    id="ratePerHour"
                    name="ratePerHour"
                    type="number"
                    step="0.01"
                    defaultValue={settings?.ratePerHour ?? 20}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="taxRatePercent">Tax rate (%)</Label>
                  <Input
                    id="taxRatePercent"
                    name="taxRatePercent"
                    type="number"
                    step="0.01"
                    defaultValue={settings?.taxRatePercent ?? 0}
                  />
                </div>
                <Button type="submit">Save Settings</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">AI Assistant</CardTitle>
            </CardHeader>
            <CardContent>
              <AISettingsForm
                initial={{
                  aiProvider: settings?.aiProvider ?? "openrouter",
                  openRouterApiKey: settings?.openRouterApiKey ?? "",
                  aiModel: settings?.aiModel ?? DEFAULT_MODEL,
                  ollamaBaseUrl: settings?.ollamaBaseUrl ?? "http://localhost:11434",
                  ollamaModel: settings?.ollamaModel ?? "",
                  fishAudioApiKey: settings?.fishAudioApiKey ?? "",
                  fishAudioModel: settings?.fishAudioModel ?? DEFAULT_TTS_MODEL,
                  fishAudioVoiceId: settings?.fishAudioVoiceId ?? "",
                }}
              />
            </CardContent>
          </Card>

          <Button asChild variant="outline">
            <Link href="/users">Manage Users</Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Agent Persona</CardTitle>
          </CardHeader>
          <CardContent>
            <PersonaForm
              initial={{
                agentName: settings?.agentName ?? "",
                agentTraits: settings?.agentTraits ?? "",
                agentStatement: settings?.agentStatement ?? "",
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Projects (sandboxed coding)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              The assistant can write code, small apps/sites, and documents as versioned artifacts in a
              sandbox completely separate from this app&apos;s own source — it can never touch the shop
              system itself.
            </p>
            <form action={updateProjectsSettings} className="flex items-center gap-2">
              <Checkbox
                id="autonomousProjectWrites"
                name="autonomousProjectWrites"
                defaultChecked={settings?.autonomousProjectWrites ?? false}
              />
              <Label htmlFor="autonomousProjectWrites" className="font-normal">
                Autonomous mode — write immediately, skip approval
              </Label>
              <Button type="submit" size="sm" variant="outline">
                Save
              </Button>
            </form>
            <p className="text-xs text-muted-foreground">
              Off by default: every file the assistant creates or changes waits as a pending version until
              you approve it on the Projects page.
            </p>
            <Button asChild variant="outline">
              <Link href="/projects">Open Projects</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Background Agent</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Runs as a separate process (<code className="text-xs">npm run background-agent</code>) that
              periodically checks low stock, stale orders, and aging unpaid invoices — and can act on
              obvious, low-risk fixes — independently of the chat assistant, which keeps working normally
              either way.
            </p>
            <form action={updateBackgroundAgentSettings} className="space-y-3">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="backgroundAgentEnabled"
                  name="backgroundAgentEnabled"
                  defaultChecked={settings?.backgroundAgentEnabled ?? false}
                />
                <Label htmlFor="backgroundAgentEnabled" className="font-normal">
                  Enabled
                </Label>
              </div>
              <div className="max-w-[160px] space-y-1">
                <Label htmlFor="backgroundAgentIntervalMinutes">Run every (minutes)</Label>
                <Input
                  id="backgroundAgentIntervalMinutes"
                  name="backgroundAgentIntervalMinutes"
                  type="number"
                  min={5}
                  defaultValue={settings?.backgroundAgentIntervalMinutes ?? 60}
                />
              </div>
              <Button type="submit" size="sm">
                Save
              </Button>
            </form>
            <div className="text-xs text-muted-foreground">
              {settings?.backgroundAgentLastRunAt ? (
                <>
                  <p>Last ran: {new Date(settings.backgroundAgentLastRunAt).toLocaleString()}</p>
                  {settings.backgroundAgentLastSummary && (
                    <p className="mt-1 text-foreground">{settings.backgroundAgentLastSummary}</p>
                  )}
                </>
              ) : (
                <p>Hasn&apos;t run yet — start the worker with `npm run background-agent`.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cloudflare Tunnel (phone / remote access)</CardTitle>
          </CardHeader>
          <CardContent>
            <TunnelPanel />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
