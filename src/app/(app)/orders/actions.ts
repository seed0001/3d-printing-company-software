"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";
import type { OrderStatus } from "@/generated/prisma/client";

export type OrderItemInput = {
  description: string;
  quantity: number;
  materialId?: string | null;
  estWeightGrams?: number | null;
  estPrintTimeMin?: number | null;
  unitPrice: number;
};

export async function createOrder(formData: FormData) {
  const user = await requireUser();

  const customerId = formData.get("customerId") as string;
  const dueDate = formData.get("dueDate") as string;
  const notes = (formData.get("notes") as string) || null;
  const itemsJson = formData.get("items") as string;
  const items: OrderItemInput[] = itemsJson ? JSON.parse(itemsJson) : [];

  if (!customerId) throw new Error("Customer is required");
  if (items.length === 0) throw new Error("At least one line item is required");

  const order = await prisma.order.create({
    data: {
      customerId,
      dueDate: dueDate ? new Date(dueDate) : null,
      notes,
      createdById: user.id,
      items: {
        create: items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          materialId: item.materialId || null,
          estWeightGrams: item.estWeightGrams ?? null,
          estPrintTimeMin: item.estPrintTimeMin ?? null,
          unitPrice: item.unitPrice,
          printJob: { create: {} },
        })),
      },
    },
  });

  revalidatePath("/orders");
  revalidatePath("/queue");
  redirect(`/orders/${order.id}`);
}

export async function updateOrderStatus(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  const status = formData.get("status") as OrderStatus;
  await prisma.order.update({ where: { id }, data: { status } });
  revalidatePath("/orders");
  revalidatePath(`/orders/${id}`);
}

export async function updateOrderDetails(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  const dueDate = formData.get("dueDate") as string;
  const notes = (formData.get("notes") as string) || null;
  await prisma.order.update({
    where: { id },
    data: { dueDate: dueDate ? new Date(dueDate) : null, notes },
  });
  revalidatePath(`/orders/${id}`);
}

export async function deleteOrder(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  await prisma.order.delete({ where: { id } });
  revalidatePath("/orders");
  redirect("/orders");
}
