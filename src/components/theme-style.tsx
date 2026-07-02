import { getActiveTheme } from "@/lib/theme/theme";
import { THEME_TOKENS } from "@/lib/theme/tokens";

export async function ThemeStyle() {
  const theme = await getActiveTheme();
  const tokens = JSON.parse(theme.tokens) as Record<string, string>;

  const declarations = THEME_TOKENS.filter((t) => tokens[t.key])
    .map((t) => `${t.cssVar}: ${tokens[t.key]};`)
    .join("\n");

  return (
    <style
      id="dynamic-theme"
      // Overrides the built-in defaults from globals.css — applied after it in the document,
      // so equal-specificity :root rules here win.
      dangerouslySetInnerHTML={{ __html: `:root, .dark {\n${declarations}\n}` }}
    />
  );
}
