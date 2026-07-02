"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";
import { deleteMemory as deleteMemoryRecord } from "@/lib/ai/memory";

export async function deleteMemory(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  await deleteMemoryRecord(id);
  revalidatePath("/memory");
}

export async function clearUserProfile(formData: FormData) {
  await requireUser();
  const userId = formData.get("userId") as string;
  await prisma.userProfileMemory.deleteMany({ where: { userId } });
  revalidatePath("/memory");
}

export async function clearBusinessProfile() {
  await requireUser();
  await prisma.businessProfileMemory.deleteMany({ where: { id: "singleton" } });
  revalidatePath("/memory");
}
