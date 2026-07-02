import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { logoutAction } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { MobileChat } from "./mobile-chat";

export default async function MobilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  const agentName = settings?.agentName || "Assistant";

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        <div>
          <p className="font-semibold leading-tight">{agentName}</p>
          <p className="text-xs text-muted-foreground">{session.user.name}</p>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="ghost" size="icon">
            <LogOut className="size-4" />
          </Button>
        </form>
      </header>
      <MobileChat />
    </div>
  );
}
