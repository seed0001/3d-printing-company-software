"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";
import type { PrinterStatus } from "@/generated/prisma/client";

export async function createPrinter(formData: FormData) {
  await requireUser();
  const name = (formData.get("name") as string)?.trim();
  const model = (formData.get("model") as string)?.trim() || null;
  if (!name) throw new Error("Name is required");

  await prisma.printer.create({ data: { name, model } });
  revalidatePath("/printers");
}

export async function updatePrinterStatus(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  const status = formData.get("status") as PrinterStatus;
  await prisma.printer.update({ where: { id }, data: { status } });
  revalidatePath("/printers");
  revalidatePath("/queue");
}

export async function updatePrinterNotes(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  const notes = (formData.get("notes") as string) || null;
  await prisma.printer.update({ where: { id }, data: { notes } });
  revalidatePath("/printers");
}

export async function deletePrinter(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  await prisma.printer.delete({ where: { id } });
  revalidatePath("/printers");
}
