"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";

export async function generateInvoiceFromOrder(formData: FormData) {
  await requireUser();
  const orderId = formData.get("orderId") as string;

  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { items: true, invoice: true },
  });

  if (order.invoice) redirect(`/invoices/${order.invoice.id}`);

  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  const taxRate = settings?.taxRatePercent ?? 0;

  const subtotal = order.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const tax = subtotal * (taxRate / 100);
  const total = subtotal + tax;

  const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`;

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      orderId: order.id,
      subtotal,
      tax,
      total,
      status: "DRAFT",
    },
  });

  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/invoices");
  redirect(`/invoices/${invoice.id}`);
}

export async function updateInvoiceStatus(formData: FormData) {
  await requireUser();
  const id = formData.get("id") as string;
  const status = formData.get("status") as "DRAFT" | "SENT" | "PAID" | "OVERDUE";
  await prisma.invoice.update({
    where: { id },
    data: { status, paidAt: status === "PAID" ? new Date() : undefined },
  });
  revalidatePath(`/invoices/${id}`);
  revalidatePath("/invoices");
}

export async function recordPayment(formData: FormData) {
  await requireUser();
  const invoiceId = formData.get("invoiceId") as string;
  const amount = Number(formData.get("amount"));
  const method = (formData.get("method") as string) || null;

  if (!amount || amount <= 0) throw new Error("Payment amount must be greater than 0");

  await prisma.payment.create({
    data: { invoiceId, amount, method: method ?? undefined },
  });

  const invoice = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: { payments: true },
  });
  const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
  if (totalPaid >= invoice.total && invoice.status !== "PAID") {
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: "PAID", paidAt: new Date() },
    });
  }

  revalidatePath(`/invoices/${invoiceId}`);
  revalidatePath("/invoices");
}
