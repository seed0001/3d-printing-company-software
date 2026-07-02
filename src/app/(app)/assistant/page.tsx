import { prisma } from "@/lib/prisma";
import { AssistantChat } from "./chat-client";

export default async function AssistantPage() {
  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  const agentName = settings?.agentName || "Assistant";

  return (
    <div className="flex h-full flex-col gap-3">
      <div>
        <h1 className="text-xl font-semibold">{agentName}</h1>
        <p className="text-sm text-muted-foreground">
          Your AI shop manager — ask questions or hand it tasks across orders, printers, inventory, and invoicing.
        </p>
      </div>
      <AssistantChat />
    </div>
  );
}
