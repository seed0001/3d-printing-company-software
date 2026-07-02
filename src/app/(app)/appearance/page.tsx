import Link from "next/link";
import { listThemes } from "@/lib/theme/theme";
import { activateThemeAction, deleteThemeAction } from "./actions";
import { THEME_TOKENS } from "@/lib/theme/tokens";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AppearancePage() {
  const themes = await listThemes();

  const swatchKeys = ["background", "primary", "secondary", "accent", "destructive"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Appearance</h1>
          <p className="text-sm text-muted-foreground">
            Save as many color themes as you want and switch which one is live for everyone.
          </p>
        </div>
        <Button asChild>
          <Link href="/appearance/new">New Theme</Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {themes.map((theme) => {
          const tokens = JSON.parse(theme.tokens) as Record<string, string>;
          return (
            <Card key={theme.id} className={theme.isActive ? "border-primary" : undefined}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">{theme.name}</CardTitle>
                {theme.isActive && <Badge>Active</Badge>}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-1">
                  {swatchKeys.map((key) => (
                    <span
                      key={key}
                      className="size-8 rounded-full border"
                      style={{ backgroundColor: tokens[key] }}
                      title={THEME_TOKENS.find((t) => t.key === key)?.label}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/appearance/${theme.id}`}>Edit</Link>
                  </Button>
                  {!theme.isActive && (
                    <form action={activateThemeAction}>
                      <input type="hidden" name="id" value={theme.id} />
                      <Button type="submit" size="sm">
                        Activate
                      </Button>
                    </form>
                  )}
                  {themes.length > 1 && (
                    <form action={deleteThemeAction}>
                      <input type="hidden" name="id" value={theme.id} />
                      <Button type="submit" size="sm" variant="ghost" className="text-destructive">
                        Delete
                      </Button>
                    </form>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
