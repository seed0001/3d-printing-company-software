"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles } from "lucide-react";
import { updatePersonaSettings } from "./actions";

export function PersonaForm({
  initial,
}: {
  initial: { agentName: string; agentTraits: string; agentStatement: string };
}) {
  const [name, setName] = useState(initial.agentName);
  const [traits, setTraits] = useState(initial.agentTraits);
  const [statement, setStatement] = useState(initial.agentStatement);
  const [enhancing, setEnhancing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enhance() {
    setEnhancing(true);
    setError(null);
    try {
      const res = await fetch("/api/assistant/enhance-persona", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, traits, statement }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to enhance statement");
        return;
      }
      setStatement(data.statement);
    } catch {
      setError("Failed to reach the AI assistant.");
    } finally {
      setEnhancing(false);
    }
  }

  return (
    <form action={updatePersonaSettings} className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="agentName">Agent Name</Label>
        <Input
          id="agentName"
          name="agentName"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Fabby"
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="agentTraits">Traits</Label>
        <Input
          id="agentTraits"
          name="agentTraits"
          value={traits}
          onChange={(e) => setTraits(e.target.value)}
          placeholder="e.g. friendly, concise, a little playful"
        />
        <p className="text-xs text-muted-foreground">Comma-separated personality traits.</p>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label htmlFor="agentStatement">Agent Statement</Label>
          <Button type="button" variant="outline" size="sm" onClick={enhance} disabled={enhancing}>
            <Sparkles className="size-4" />
            {enhancing ? "Enhancing..." : "Enhance with AI"}
          </Button>
        </div>
        <Textarea
          id="agentStatement"
          name="agentStatement"
          value={statement}
          onChange={(e) => setStatement(e.target.value)}
          placeholder="Describe how this agent should behave, its tone, and what it should focus on..."
          rows={10}
          className="resize-y"
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <Button type="submit">Save Persona</Button>
    </form>
  );
}
