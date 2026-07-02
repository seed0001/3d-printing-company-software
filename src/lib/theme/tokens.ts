export type ThemeToken = {
  key: string;
  cssVar: string;
  label: string;
  group: string;
  hasAlpha?: boolean;
};

export const THEME_TOKENS: ThemeToken[] = [
  { key: "background", cssVar: "--background", label: "Background", group: "Base" },
  { key: "foreground", cssVar: "--foreground", label: "Text", group: "Base" },

  { key: "card", cssVar: "--card", label: "Background", group: "Cards" },
  { key: "cardForeground", cssVar: "--card-foreground", label: "Text", group: "Cards" },

  { key: "popover", cssVar: "--popover", label: "Background", group: "Popovers & Menus" },
  { key: "popoverForeground", cssVar: "--popover-foreground", label: "Text", group: "Popovers & Menus" },

  { key: "primary", cssVar: "--primary", label: "Background", group: "Primary Buttons" },
  { key: "primaryForeground", cssVar: "--primary-foreground", label: "Text", group: "Primary Buttons" },

  { key: "secondary", cssVar: "--secondary", label: "Background", group: "Secondary Buttons" },
  { key: "secondaryForeground", cssVar: "--secondary-foreground", label: "Text", group: "Secondary Buttons" },

  { key: "muted", cssVar: "--muted", label: "Background", group: "Muted Areas" },
  { key: "mutedForeground", cssVar: "--muted-foreground", label: "Text", group: "Muted Areas" },

  { key: "accent", cssVar: "--accent", label: "Background", group: "Accent / Hover" },
  { key: "accentForeground", cssVar: "--accent-foreground", label: "Text", group: "Accent / Hover" },

  { key: "destructive", cssVar: "--destructive", label: "Destructive / Danger", group: "Status" },

  { key: "border", cssVar: "--border", label: "Border", group: "Borders & Focus", hasAlpha: true },
  { key: "input", cssVar: "--input", label: "Input Outline", group: "Borders & Focus", hasAlpha: true },
  { key: "ring", cssVar: "--ring", label: "Focus Ring", group: "Borders & Focus" },

  { key: "chart1", cssVar: "--chart-1", label: "Chart 1", group: "Charts" },
  { key: "chart2", cssVar: "--chart-2", label: "Chart 2", group: "Charts" },
  { key: "chart3", cssVar: "--chart-3", label: "Chart 3", group: "Charts" },
  { key: "chart4", cssVar: "--chart-4", label: "Chart 4", group: "Charts" },
  { key: "chart5", cssVar: "--chart-5", label: "Chart 5", group: "Charts" },

  { key: "sidebar", cssVar: "--sidebar", label: "Background", group: "Sidebar" },
  { key: "sidebarForeground", cssVar: "--sidebar-foreground", label: "Text", group: "Sidebar" },
  { key: "sidebarPrimary", cssVar: "--sidebar-primary", label: "Active Item", group: "Sidebar" },
  {
    key: "sidebarPrimaryForeground",
    cssVar: "--sidebar-primary-foreground",
    label: "Active Item Text",
    group: "Sidebar",
  },
  { key: "sidebarAccent", cssVar: "--sidebar-accent", label: "Hover", group: "Sidebar" },
  {
    key: "sidebarAccentForeground",
    cssVar: "--sidebar-accent-foreground",
    label: "Hover Text",
    group: "Sidebar",
  },
  { key: "sidebarBorder", cssVar: "--sidebar-border", label: "Border", group: "Sidebar", hasAlpha: true },
  { key: "sidebarRing", cssVar: "--sidebar-ring", label: "Focus Ring", group: "Sidebar" },
];

export const THEME_GROUPS = [...new Set(THEME_TOKENS.map((t) => t.group))];

// Hex(+alpha) approximation of the app's built-in teal/navy dark theme from globals.css,
// used as the starting point for the first saved theme.
export const DEFAULT_THEME_TOKENS: Record<string, string> = {
  background: "#161922",
  foreground: "#e7eef1",

  card: "#1b202b",
  cardForeground: "#e7eef1",

  popover: "#1b202b",
  popoverForeground: "#e7eef1",

  primary: "#4fd1c8",
  primaryForeground: "#0e1116",

  secondary: "#262c3d",
  secondaryForeground: "#e7eef1",

  muted: "#232939",
  mutedForeground: "#93a3ac",

  accent: "#2e4b57",
  accentForeground: "#eaf7f5",

  destructive: "#d9503d",

  border: "#4fd1c840",
  input: "#4fd1c826",
  ring: "#4fd1c8",

  chart1: "#4fd1c8",
  chart2: "#45a7c4",
  chart3: "#3d82ac",
  chart4: "#365f95",
  chart5: "#30407c",

  sidebar: "#12141b",
  sidebarForeground: "#dbe7ea",
  sidebarPrimary: "#4fd1c8",
  sidebarPrimaryForeground: "#0e1116",
  sidebarAccent: "#303a56",
  sidebarAccentForeground: "#e7eef1",
  sidebarBorder: "#4fd1c833",
  sidebarRing: "#4fd1c8",
};
