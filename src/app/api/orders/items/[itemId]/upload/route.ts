import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { MODELS_DIR, ALLOWED_MODEL_EXTENSIONS } from "@/lib/slicing/storage";

export async function POST(req: Request, { params }: { params: Promise<{ itemId: string }> }) {
  await requireUser();
  const { itemId } = await params;

  const item = await prisma.orderItem.findUnique({ where: { id: itemId } });
  if (!item) return NextResponse.json({ error: "Order item not found" }, { status: 404 });

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_MODEL_EXTENSIONS.includes(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type "${ext}". Allowed: ${ALLOWED_MODEL_EXTENSIONS.join(", ")}` },
      { status: 400 }
    );
  }

  await fs.mkdir(MODELS_DIR, { recursive: true });
  const storedName = `${itemId}${ext}`;
  const filePath = path.join(MODELS_DIR, storedName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filePath, buffer);

  await prisma.orderItem.update({
    where: { id: itemId },
    data: {
      modelFileName: file.name,
      modelFilePath: filePath,
      // uploading a new model invalidates any previous slice result
      gcodePath: null,
      realWeightGrams: null,
      realPrintTimeMin: null,
      slicedAt: null,
    },
  });

  return NextResponse.json({ ok: true, fileName: file.name });
}
