"use client";

import { useState } from "react";
import Link from "next/link";
import { THEME_TOKENS, THEME_GROUPS } from "@/lib/theme/tokens";
import { splitColor, combineColor } from "@/lib/theme/color-utils";
import { saveTheme } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function ColorField({
  token,
  value,
  onChange,
}: {
  token: (typeof THEME_TOKENS)[number];
  value: string;
  onChange: (next: string) => void;
}) {
  const { hex, alpha } = splitColor(value);

  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={hex}
        onChange={(e) => onChange(combineColor(e.target.value, alpha))}
        className="size-9 shrink-0 cursor-pointer rounded border bg-transparent p-0"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{token.label}</p>
        {token.hasAlpha && (
          <input
            type="range"
            min={0}
            max={100}
            value={alpha}
            onChange={(e) => onChange(combineColor(hex, Number(e.target.value)))}
            className="w-full"
          />
        )}
      </div>
    </div>
  );
}

export function ThemeEditor({
  id,
  initialName,
  initialTokens,
}: {
  id: string;
  initialName: string;
  initialTokens: Record<string, string>;
}) {
  const [name, setName] = useState(initialName);
  const [tokens, setTokens] = useState(initialTokens);

  function update(key: string, value: string) {
    setTokens((prev) => ({ ...prev, [key]: value }));
  }

  const previewStyle = Object.fromEntries(
    THEME_TOKENS.filter((t) => tokens[t.key]).map((t) => [t.cssVar, tokens[t.key]])
  ) as React.CSSProperties;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <form action={saveTheme} className="space-y-6">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="tokens" value={JSON.stringify(tokens)} />

        <div className="flex items-center justify-between">
          <div className="max-w-xs space-y-1">
            <Label htmlFor="name">Theme name</Label>
            <Input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/appearance">Cancel</Link>
          </Button>
        </div>

        {THEME_GROUPS.map((group) => (
          <div key={group} className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground">{group}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {THEME_TOKENS.filter((t) => t.group === group).map((token) => (
                <ColorField
                  key={token.key}
                  token={token}
                  value={tokens[token.key] ?? "#000000"}
                  onChange={(v) => update(token.key, v)}
                />
              ))}
            </div>
          </div>
        ))}

        <div className="flex items-center gap-2">
          <Checkbox id="activateNow" name="activateNow" defaultChecked />
          <Label htmlFor="activateNow" className="font-normal">
            Make this the active theme for everyone
          </Label>
        </div>

        <Button type="submit">Save Theme</Button>
      </form>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <p className="mb-2 text-sm font-semibold text-muted-foreground">Live preview</p>
        <div style={previewStyle} className="space-y-4 rounded-lg border bg-background p-4 text-foreground">
          <div className="flex gap-2">
            <div className="flex h-24 w-16 flex-col items-center gap-2 rounded-md bg-sidebar p-2 text-sidebar-foreground">
              <div className="w-full rounded bg-sidebar-primary py-2 text-center text-[10px] text-sidebar-primary-foreground">
                Nav
              </div>
              <div className="w-full rounded bg-sidebar-accent py-2 text-center text-[10px] text-sidebar-accent-foreground">
                Item
              </div>
            </div>
            <Card className="flex-1">
              <CardHeader>
                <CardTitle className="text-sm">Sample Card</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">Muted supporting text goes here.</p>
                <Input placeholder="Sample input" className="h-8" />
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm">Primary</Button>
            <Button size="sm" variant="secondary">
              Secondary
            </Button>
            <Button size="sm" variant="outline">
              Outline
            </Button>
            <Button size="sm" variant="ghost">
              Ghost
            </Button>
            <Button size="sm" variant="destructive">
              Destructive
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="destructive">Destructive</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>

          <div className="flex gap-1">
            {["chart1", "chart2", "chart3", "chart4", "chart5"].map((key) => (
              <span
                key={key}
                className="h-6 flex-1 rounded"
                style={{ backgroundColor: tokens[key] }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
