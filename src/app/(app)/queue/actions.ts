"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";

export async function assignPrintJob(formData: FormData) {
  await requireUser();
  const jobId = formData.get("jobId") as string;
  const printerId = formData.get("printerId") as string;

  await prisma.printJob.update({
    where: { id: jobId },
    data: { printerId: printerId || null },
  });

  revalidatePath("/queue");
}

export async function startPrintJob(formData: FormData) {
  await requireUser();
  const jobId = formData.get("jobId") as string;

  const job = await prisma.printJob.findUniqueOrThrow({ where: { id: jobId } });
  if (!job.printerId) throw new Error("Assign a printer before starting the job");

  await prisma.$transaction([
    prisma.printJob.update({
      where: { id: jobId },
      data: { status: "PRINTING", startedAt: new Date() },
    }),
    prisma.printer.update({
      where: { id: job.printerId },
      data: { status: "PRINTING" },
    }),
  ]);

  revalidatePath("/queue");
  revalidatePath("/printers");
}

export async function completePrintJob(formData: FormData) {
  await requireUser();
  const jobId = formData.get("jobId") as string;
  const filamentUsedGrams = Number(formData.get("filamentUsedGrams") || 0);

  const job = await prisma.printJob.findUniqueOrThrow({
    where: { id: jobId },
    include: { orderItem: true },
  });

  await prisma.$transaction(async (tx) => {
    await tx.printJob.update({
      where: { id: jobId },
      data: { status: "COMPLETED", completedAt: new Date(), filamentUsedGrams },
    });

    if (job.printerId) {
      await tx.printer.update({ where: { id: job.printerId }, data: { status: "IDLE" } });
    }

    const materialId = job.orderItem.materialId;
    if (materialId && filamentUsedGrams > 0) {
      await tx.material.update({
        where: { id: materialId },
        data: { stockGrams: { decrement: filamentUsedGrams } },
      });
      await tx.materialUsageLog.create({
        data: { materialId, printJobId: jobId, gramsUsed: filamentUsedGrams },
      });
    }
  });

  revalidatePath("/queue");
  revalidatePath("/printers");
  revalidatePath("/inventory");
}

export async function failPrintJob(formData: FormData) {
  await requireUser();
  const jobId = formData.get("jobId") as string;
  const notes = (formData.get("notes") as string) || null;

  const job = await prisma.printJob.findUniqueOrThrow({ where: { id: jobId } });

  await prisma.$transaction(async (tx) => {
    await tx.printJob.update({
      where: { id: jobId },
      data: { status: "FAILED", notes },
    });
    if (job.printerId) {
      await tx.printer.update({ where: { id: job.printerId }, data: { status: "IDLE" } });
    }
  });

  revalidatePath("/queue");
  revalidatePath("/printers");
}

export async function requeuePrintJob(formData: FormData) {
  await requireUser();
  const jobId = formData.get("jobId") as string;
  await prisma.printJob.update({
    where: { id: jobId },
    data: { status: "QUEUED", startedAt: null, completedAt: null },
  });
  revalidatePath("/queue");
}
