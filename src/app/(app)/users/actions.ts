"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";
import type { Role } from "@/generated/prisma/client";

export async function createUser(formData: FormData) {
  await requireAdmin();
  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;
  const role = formData.get("role") as Role;

  if (!name || !email || !password) throw new Error("Name, email, and password are required");
  if (password.length < 6) throw new Error("Password must be at least 6 characters");

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({ data: { name, email, passwordHash, role } });

  revalidatePath("/users");
}

export async function updateUserRole(formData: FormData) {
  const admin = await requireAdmin();
  const id = formData.get("id") as string;
  const role = formData.get("role") as Role;

  if (id === admin.id && role !== "ADMIN") {
    throw new Error("You cannot remove your own admin access");
  }

  await prisma.user.update({ where: { id }, data: { role } });
  revalidatePath("/users");
}

export async function deleteUser(formData: FormData) {
  const admin = await requireAdmin();
  const id = formData.get("id") as string;

  if (id === admin.id) throw new Error("You cannot delete your own account");

  await prisma.user.delete({ where: { id } });
  revalidatePath("/users");
}
