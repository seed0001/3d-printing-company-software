"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";
import type { MaterialType } from "@/generated/prisma/client";

export async function createMaterial(formData: FormData) {
  await requireUser();
  const name = (formData.get("name") as string)?.trim();
  const type = formData.get("type") as MaterialType;
  const colorHex = (formData.get("colorHex") as string)?.trim() || null;
  const costPerKg = Number(formData.get("costPerKg") || 0);
  const stockGrams = Number(formData.get("stockGrams") || 0);
  const reorderThresholdGrams = Number(formData.get("reorderThresholdGrams") || 200);
  const supplier = (formData.get("supplier") as string)?.trim() || null;

  if (!name) throw new Error("Name is required");

  await prisma.material.create({
    data: { name, type, colorHex, costPerKg, stockGrams, reorderThresholdGrams, supplier },
  });
  revalidatePath("/inventory");
}

export async function adjustStock(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  const deltaGrams = Number(formData.get("deltaGrams"));
  if (!deltaGrams) return;

  await prisma.material.update({
    where: { id },
    data: { stockGrams: { increment: deltaGrams } },
  });
  revalidatePath("/inventory");
}

export async function deleteMaterial(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  await prisma.material.delete({ where: { id } });
  revalidatePath("/inventory");
}
