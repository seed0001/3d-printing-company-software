import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ itemId: string }> }) {
  await requireUser();
  const { itemId } = await params;

  const item = await prisma.orderItem.findUnique({ where: { id: itemId } });
  if (!item?.gcodePath) {
    return NextResponse.json({ error: "No sliced G-code for this item" }, { status: 404 });
  }

  const data = await fs.readFile(item.gcodePath);
  return new NextResponse(data, {
    headers: {
      "Content-Type": "text/plain",
      "Content-Disposition": `attachment; filename="${itemId}.gcode"`,
    },
  });
}
