import { NextResponse } from "next/server";
import path from "node:path";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { sliceModel } from "@/lib/slicing/prusaslicer";
import { GCODE_DIR } from "@/lib/slicing/storage";

export async function POST(req: Request, { params }: { params: Promise<{ itemId: string }> }) {
  await requireUser();
  const { itemId } = await params;

  const item = await prisma.orderItem.findUnique({
    where: { id: itemId },
    include: { slicerProfile: true },
  });
  if (!item) return NextResponse.json({ error: "Order item not found" }, { status: 404 });
  if (!item.modelFilePath) {
    return NextResponse.json({ error: "Upload a model file before slicing" }, { status: 400 });
  }

  const { slicerProfileId } = await req.json().catch(() => ({ slicerProfileId: item.slicerProfileId }));
  const profile = slicerProfileId
    ? await prisma.slicerProfile.findUnique({ where: { id: slicerProfileId } })
    : item.slicerProfile;

  if (!profile) {
    return NextResponse.json({ error: "Select a slicer profile before slicing" }, { status: 400 });
  }

  let result;
  try {
    result = await sliceModel(item.modelFilePath, GCODE_DIR, itemId, {
      layerHeightMm: profile.layerHeightMm,
      infillPercent: profile.infillPercent,
      nozzleDiameterMm: profile.nozzleDiameterMm,
      filamentDiameterMm: profile.filamentDiameterMm,
      filamentDensity: profile.filamentDensity,
      perimeters: profile.perimeters,
      supportsEnabled: profile.supportsEnabled,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Slicing failed" },
      { status: 500 }
    );
  }

  const updated = await prisma.orderItem.update({
    where: { id: itemId },
    data: {
      slicerProfileId: profile.id,
      gcodePath: result.gcodePath,
      realWeightGrams: result.weightGrams,
      realPrintTimeMin: result.printTimeMin,
      slicedAt: new Date(),
    },
  });

  return NextResponse.json({
    ok: true,
    weightGrams: updated.realWeightGrams,
    printTimeMin: updated.realPrintTimeMin,
    gcodeFileName: path.basename(result.gcodePath),
  });
}
