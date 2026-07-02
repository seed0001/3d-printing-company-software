import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveTheme } from "@/lib/theme/theme";
import { ThemeEditor } from "../theme-editor";

export default async function ThemeEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (id === "new") {
    const active = await getActiveTheme();
    const tokens = JSON.parse(active.tokens) as Record<string, string>;
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">New Theme</h1>
        <ThemeEditor id="new" initialName="New Theme" initialTokens={tokens} />
      </div>
    );
  }

  const theme = await prisma.colorTheme.findUnique({ where: { id } });
  if (!theme) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Edit Theme</h1>
      <ThemeEditor id={theme.id} initialName={theme.name} initialTokens={JSON.parse(theme.tokens)} />
    </div>
  );
}
