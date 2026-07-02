"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";

export async function createSlicerProfile(formData: FormData) {
  await requireUser();
  const name = (formData.get("name") as string)?.trim();
  if (!name) throw new Error("Name is required");

  await prisma.slicerProfile.create({
    data: {
      name,
      layerHeightMm: Number(formData.get("layerHeightMm") || 0.2),
      infillPercent: Number(formData.get("infillPercent") || 15),
      nozzleDiameterMm: Number(formData.get("nozzleDiameterMm") || 0.4),
      filamentDiameterMm: Number(formData.get("filamentDiameterMm") || 1.75),
      filamentDensity: Number(formData.get("filamentDensity") || 1.24),
      perimeters: Number(formData.get("perimeters") || 2),
      supportsEnabled: formData.get("supportsEnabled") === "on",
    },
  });

  revalidatePath("/slicer-profiles");
}

export async function deleteSlicerProfile(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  await prisma.slicerProfile.delete({ where: { id } });
  revalidatePath("/slicer-profiles");
}
