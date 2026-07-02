import type { ChatCompletionTool } from "openai/resources/chat/completions";
import { prisma } from "@/lib/prisma";
import {
  addMemory,
  searchMemories,
  getUserProfile,
  upsertUserProfile,
  getBusinessProfile,
  upsertBusinessProfile,
} from "@/lib/ai/memory";
import { sliceModel } from "@/lib/slicing/prusaslicer";
import { GCODE_DIR } from "@/lib/slicing/storage";
import { listArtifacts, getArtifact, createArtifact, reviseArtifact } from "@/lib/projects/artifacts";

export const toolDefinitions: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "remember",
      description:
        "Save something to memory. Use SHORT_TERM for things only relevant to the current conversation/session, " +
        "LONG_TERM for durable facts worth keeping indefinitely, and EPISODIC for a record of a specific event/interaction " +
        "(episodic memories are semantically searchable later via the recall tool).",
      parameters: {
        type: "object",
        properties: {
          kind: { type: "string", enum: ["SHORT_TERM", "LONG_TERM", "EPISODIC"] },
          content: { type: "string" },
        },
        required: ["kind", "content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "recall",
      description: "Search memory (semantically, falling back to keyword match) for relevant past facts or episodes.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          kind: { type: "string", enum: ["SHORT_TERM", "LONG_TERM", "EPISODIC"] },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_current_user_profile",
      description: "Get any saved profile notes about the current user you're talking to.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "update_current_user_profile",
      description: "Update the saved profile notes about the current user (preferences, working style, context).",
      parameters: {
        type: "object",
        properties: { content: { type: "string" } },
        required: ["content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_business_profile",
      description: "Get the saved business profile (shop name, hours, specialties, policies, etc.).",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "update_business_profile",
      description:
        "Update the saved business profile when you learn something lasting about the business itself " +
        "(hours, specialties, policies, pricing philosophy, etc.) — merge with what's already known rather " +
        "than discarding it; call get_business_profile first if you need to see the current content.",
      parameters: {
        type: "object",
        properties: { content: { type: "string" } },
        required: ["content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_dashboard_summary",
      description:
        "Get a high-level snapshot of the shop: active print job count, printer statuses, low-stock materials, orders due soon, and revenue this month.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "list_customers",
      description: "List customers, optionally filtered by a search term matching name/email/phone.",
      parameters: {
        type: "object",
        properties: { search: { type: "string" } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_customer",
      description: "Create a new customer.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          notes: { type: "string" },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_orders",
      description: "List orders, optionally filtered by status.",
      parameters: {
        type: "object",
        properties: {
          status: {
            type: "string",
            enum: [
              "QUOTE",
              "CONFIRMED",
              "PRINTING",
              "POST_PROCESSING",
              "READY",
              "DELIVERED",
              "CANCELLED",
            ],
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_order",
      description: "Get full details of a single order including line items and print jobs.",
      parameters: {
        type: "object",
        properties: { orderId: { type: "string" } },
        required: ["orderId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_order",
      description:
        "Create a new order for a customer with one or more line items. Look up the customerId and any materialId first via list_customers / list_materials.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string" },
          dueDate: { type: "string", description: "ISO date, optional" },
          notes: { type: "string" },
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                description: { type: "string" },
                quantity: { type: "number" },
                materialId: { type: "string" },
                estWeightGrams: { type: "number" },
                estPrintTimeMin: { type: "number" },
                unitPrice: { type: "number" },
              },
              required: ["description", "quantity", "unitPrice"],
            },
          },
        },
        required: ["customerId", "items"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_order_status",
      description: "Update the status of an order.",
      parameters: {
        type: "object",
        properties: {
          orderId: { type: "string" },
          status: {
            type: "string",
            enum: [
              "QUOTE",
              "CONFIRMED",
              "PRINTING",
              "POST_PROCESSING",
              "READY",
              "DELIVERED",
              "CANCELLED",
            ],
          },
        },
        required: ["orderId", "status"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_printers",
      description: "List all printers and their current status.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "update_printer_status",
      description: "Set a printer's status (IDLE, PRINTING, MAINTENANCE, OFFLINE).",
      parameters: {
        type: "object",
        properties: {
          printerId: { type: "string" },
          status: { type: "string", enum: ["IDLE", "PRINTING", "MAINTENANCE", "OFFLINE"] },
        },
        required: ["printerId", "status"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_print_jobs",
      description: "List print jobs, optionally filtered by status.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["QUEUED", "PRINTING", "COMPLETED", "FAILED"] },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "assign_print_job",
      description: "Assign a queued print job to a printer.",
      parameters: {
        type: "object",
        properties: { jobId: { type: "string" }, printerId: { type: "string" } },
        required: ["jobId", "printerId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "start_print_job",
      description: "Mark an assigned print job as printing. The job must already have a printer assigned.",
      parameters: {
        type: "object",
        properties: { jobId: { type: "string" } },
        required: ["jobId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "complete_print_job",
      description:
        "Mark a print job as completed. Deducts the used filament from material stock automatically.",
      parameters: {
        type: "object",
        properties: {
          jobId: { type: "string" },
          filamentUsedGrams: { type: "number" },
        },
        required: ["jobId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "fail_print_job",
      description: "Mark a print job as failed and free up its printer.",
      parameters: {
        type: "object",
        properties: { jobId: { type: "string" }, notes: { type: "string" } },
        required: ["jobId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_materials",
      description: "List materials with current stock levels.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "create_material",
      description: "Add a new material/filament type to inventory.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          type: { type: "string", enum: ["PLA", "PETG", "ABS", "TPU", "RESIN", "OTHER"] },
          costPerKg: { type: "number" },
          stockGrams: { type: "number" },
          reorderThresholdGrams: { type: "number" },
          colorHex: { type: "string" },
          supplier: { type: "string" },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "adjust_material_stock",
      description: "Adjust a material's stock by a delta in grams (positive to add, negative to remove).",
      parameters: {
        type: "object",
        properties: { materialId: { type: "string" }, deltaGrams: { type: "number" } },
        required: ["materialId", "deltaGrams"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_invoice",
      description: "Generate an invoice from an order's line items.",
      parameters: {
        type: "object",
        properties: { orderId: { type: "string" } },
        required: ["orderId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "record_payment",
      description: "Record a payment against an invoice.",
      parameters: {
        type: "object",
        properties: {
          invoiceId: { type: "string" },
          amount: { type: "number" },
          method: { type: "string" },
        },
        required: ["invoiceId", "amount"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_operational_alerts",
      description:
        "A consolidated check across the shop: materials at/below their reorder threshold, orders that have " +
        "been sitting in the same status for more than 5 days, and unpaid invoices older than 14 days. Use " +
        "this proactively, especially during a periodic/background check.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "list_slicer_profiles",
      description: "List saved slicer profiles (layer height, infill, nozzle/filament settings, supports).",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "slice_order_item",
      description:
        "Slice an order item's uploaded 3D model with PrusaSlicer to get the real print time and filament " +
        "weight (replacing manual estimates). The item must already have a model file uploaded by a human " +
        "through the order page — you cannot upload files yourself, only trigger slicing on what's there.",
      parameters: {
        type: "object",
        properties: {
          orderItemId: { type: "string" },
          slicerProfileId: { type: "string" },
        },
        required: ["orderItemId", "slicerProfileId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_artifacts",
      description:
        "List artifacts in the sandboxed Projects workspace (code, documents, small apps/sites you've built). " +
        "This is a separate sandbox — it can never touch this shop app's own source code.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_artifact",
      description: "Get an artifact's full current content and version history before revising it.",
      parameters: {
        type: "object",
        properties: { artifactId: { type: "string" } },
        required: ["artifactId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_artifact",
      description:
        "Create a new artifact (file) in the sandboxed Projects workspace — code in any language, a webpage, " +
        "a document, etc. Unless autonomous mode is on, this creates a PENDING version that a human must " +
        "approve before it's written to disk.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          filePath: {
            type: "string",
            description: "Relative path within the sandbox, e.g. \"my-site/index.html\"",
          },
          language: { type: "string" },
          content: { type: "string" },
          reason: { type: "string", description: "Brief note on what this is / why you created it" },
        },
        required: ["title", "filePath", "content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "revise_artifact",
      description:
        "Revise an existing artifact — either replace its entire content, or patch just one section by giving " +
        "the exact old text and its replacement (like a find-and-replace; oldString must match exactly once). " +
        "Prefer patch mode for small, targeted changes so you don't have to resend the whole file. Unless " +
        "autonomous mode is on, this creates a PENDING version that a human must approve.",
      parameters: {
        type: "object",
        properties: {
          artifactId: { type: "string" },
          mode: { type: "string", enum: ["replace", "patch"] },
          content: { type: "string", description: "Required for mode 'replace'" },
          oldString: { type: "string", description: "Required for mode 'patch' — must be unique in the file" },
          newString: { type: "string", description: "Required for mode 'patch'" },
          reason: { type: "string" },
        },
        required: ["artifactId", "mode"],
      },
    },
  },
];

type OrderStatus =
  | "QUOTE"
  | "CONFIRMED"
  | "PRINTING"
  | "POST_PROCESSING"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";

export const toolHandlers: Record<
  string,
  (args: any, ctx: { userId: string }) => Promise<unknown>
> = {
  async remember({ kind, content }: { kind: "SHORT_TERM" | "LONG_TERM" | "EPISODIC"; content: string }) {
    const memory = await addMemory(kind, content);
    return { id: memory.id, saved: true };
  },

  async recall({ query, kind }: { query: string; kind?: "SHORT_TERM" | "LONG_TERM" | "EPISODIC" }) {
    const results = await searchMemories(query, kind, 5);
    return results.map((r) => ({ content: r.content, kind: r.kind, score: r.score }));
  },

  async get_current_user_profile(_args: unknown, ctx: { userId: string }) {
    const profile = await getUserProfile(ctx.userId);
    return { content: profile?.content ?? null };
  },

  async update_current_user_profile({ content }: { content: string }, ctx: { userId: string }) {
    await upsertUserProfile(ctx.userId, content);
    return { saved: true };
  },

  async get_business_profile() {
    const profile = await getBusinessProfile();
    return { content: profile?.content ?? null };
  },

  async update_business_profile({ content }: { content: string }) {
    await upsertBusinessProfile(content);
    return { saved: true };
  },

  async get_dashboard_summary() {
    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [activeJobs, printers, materials, dueSoonOrders, paidInvoices] = await Promise.all([
      prisma.printJob.count({ where: { status: { in: ["QUEUED", "PRINTING"] } } }),
      prisma.printer.findMany({ select: { name: true, status: true } }),
      prisma.material.findMany({ select: { name: true, stockGrams: true, reorderThresholdGrams: true } }),
      prisma.order.findMany({
        where: { dueDate: { lte: weekFromNow, gte: now }, status: { notIn: ["DELIVERED", "CANCELLED"] } },
        select: { id: true, dueDate: true, customer: { select: { name: true } } },
      }),
      prisma.invoice.findMany({ where: { status: "PAID", paidAt: { gte: monthStart } }, select: { total: true } }),
    ]);

    return {
      activePrintJobs: activeJobs,
      printers,
      lowStockMaterials: materials.filter((m) => m.stockGrams <= m.reorderThresholdGrams),
      ordersDueSoon: dueSoonOrders,
      revenueThisMonth: paidInvoices.reduce((sum, i) => sum + i.total, 0),
    };
  },

  async list_customers({ search }: { search?: string }) {
    return prisma.customer.findMany({
      where: search
        ? { OR: [{ name: { contains: search } }, { email: { contains: search } }, { phone: { contains: search } }] }
        : undefined,
      orderBy: { name: "asc" },
    });
  },

  async create_customer(args: { name: string; email?: string; phone?: string; notes?: string }) {
    return prisma.customer.create({ data: args });
  },

  async list_orders({ status }: { status?: OrderStatus }) {
    return prisma.order.findMany({
      where: status ? { status } : undefined,
      include: { customer: { select: { name: true } }, items: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  },

  async get_order({ orderId }: { orderId: string }) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true, items: { include: { material: true, printJob: true } }, invoice: true },
    });
    if (!order) throw new Error(`Order ${orderId} not found`);
    return order;
  },

  async create_order(args: {
    customerId: string;
    dueDate?: string;
    notes?: string;
    items: {
      description: string;
      quantity: number;
      materialId?: string;
      estWeightGrams?: number;
      estPrintTimeMin?: number;
      unitPrice: number;
    }[];
  }) {
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    const order = await prisma.order.create({
      data: {
        customerId: args.customerId,
        dueDate: args.dueDate ? new Date(args.dueDate) : null,
        notes: args.notes,
        createdById: admin!.id,
        items: {
          create: args.items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            materialId: item.materialId,
            estWeightGrams: item.estWeightGrams,
            estPrintTimeMin: item.estPrintTimeMin,
            unitPrice: item.unitPrice,
            printJob: { create: {} },
          })),
        },
      },
      include: { items: true },
    });
    return order;
  },

  async update_order_status({ orderId, status }: { orderId: string; status: OrderStatus }) {
    return prisma.order.update({ where: { id: orderId }, data: { status } });
  },

  async list_printers() {
    return prisma.printer.findMany({ orderBy: { name: "asc" } });
  },

  async update_printer_status({
    printerId,
    status,
  }: {
    printerId: string;
    status: "IDLE" | "PRINTING" | "MAINTENANCE" | "OFFLINE";
  }) {
    return prisma.printer.update({ where: { id: printerId }, data: { status } });
  },

  async list_print_jobs({ status }: { status?: "QUEUED" | "PRINTING" | "COMPLETED" | "FAILED" }) {
    return prisma.printJob.findMany({
      where: status ? { status } : undefined,
      include: { orderItem: { include: { order: { include: { customer: true } } } }, printer: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  },

  async assign_print_job({ jobId, printerId }: { jobId: string; printerId: string }) {
    return prisma.printJob.update({ where: { id: jobId }, data: { printerId } });
  },

  async start_print_job({ jobId }: { jobId: string }) {
    const job = await prisma.printJob.findUniqueOrThrow({ where: { id: jobId } });
    if (!job.printerId) throw new Error("Assign a printer to this job before starting it");
    const [, printer] = await prisma.$transaction([
      prisma.printJob.update({ where: { id: jobId }, data: { status: "PRINTING", startedAt: new Date() } }),
      prisma.printer.update({ where: { id: job.printerId }, data: { status: "PRINTING" } }),
    ]);
    return printer;
  },

  async complete_print_job({ jobId, filamentUsedGrams }: { jobId: string; filamentUsedGrams?: number }) {
    const job = await prisma.printJob.findUniqueOrThrow({ where: { id: jobId }, include: { orderItem: true } });
    const grams = filamentUsedGrams ?? job.orderItem.estWeightGrams ?? 0;

    return prisma.$transaction(async (tx) => {
      const updated = await tx.printJob.update({
        where: { id: jobId },
        data: { status: "COMPLETED", completedAt: new Date(), filamentUsedGrams: grams },
      });
      if (job.printerId) {
        await tx.printer.update({ where: { id: job.printerId }, data: { status: "IDLE" } });
      }
      if (job.orderItem.materialId && grams > 0) {
        await tx.material.update({
          where: { id: job.orderItem.materialId },
          data: { stockGrams: { decrement: grams } },
        });
        await tx.materialUsageLog.create({
          data: { materialId: job.orderItem.materialId, printJobId: jobId, gramsUsed: grams },
        });
      }
      return updated;
    });
  },

  async fail_print_job({ jobId, notes }: { jobId: string; notes?: string }) {
    const job = await prisma.printJob.findUniqueOrThrow({ where: { id: jobId } });
    return prisma.$transaction(async (tx) => {
      const updated = await tx.printJob.update({ where: { id: jobId }, data: { status: "FAILED", notes } });
      if (job.printerId) {
        await tx.printer.update({ where: { id: job.printerId }, data: { status: "IDLE" } });
      }
      return updated;
    });
  },

  async list_materials() {
    return prisma.material.findMany({ orderBy: { name: "asc" } });
  },

  async create_material(args: {
    name: string;
    type?: "PLA" | "PETG" | "ABS" | "TPU" | "RESIN" | "OTHER";
    costPerKg?: number;
    stockGrams?: number;
    reorderThresholdGrams?: number;
    colorHex?: string;
    supplier?: string;
  }) {
    return prisma.material.create({ data: { type: "PLA", ...args } });
  },

  async adjust_material_stock({ materialId, deltaGrams }: { materialId: string; deltaGrams: number }) {
    return prisma.material.update({ where: { id: materialId }, data: { stockGrams: { increment: deltaGrams } } });
  },

  async generate_invoice({ orderId }: { orderId: string }) {
    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, invoice: true } });
    if (order.invoice) return order.invoice;

    const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
    const taxRate = settings?.taxRatePercent ?? 0;
    const subtotal = order.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const tax = subtotal * (taxRate / 100);

    return prisma.invoice.create({
      data: {
        invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
        orderId: order.id,
        subtotal,
        tax,
        total: subtotal + tax,
        status: "DRAFT",
      },
    });
  },

  async record_payment({ invoiceId, amount, method }: { invoiceId: string; amount: number; method?: string }) {
    await prisma.payment.create({ data: { invoiceId, amount, method } });
    const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { payments: true } });
    const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
    if (totalPaid >= invoice.total && invoice.status !== "PAID") {
      return prisma.invoice.update({ where: { id: invoiceId }, data: { status: "PAID", paidAt: new Date() } });
    }
    return invoice;
  },

  async get_operational_alerts() {
    const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

    const [materials, staleOrders, agingInvoices] = await Promise.all([
      prisma.material.findMany({ select: { id: true, name: true, stockGrams: true, reorderThresholdGrams: true } }),
      prisma.order.findMany({
        where: {
          status: { in: ["QUOTE", "CONFIRMED", "PRINTING", "POST_PROCESSING"] },
          updatedAt: { lte: fiveDaysAgo },
        },
        select: { id: true, status: true, updatedAt: true, customer: { select: { name: true } } },
      }),
      prisma.invoice.findMany({
        where: { status: { in: ["DRAFT", "SENT"] }, createdAt: { lte: fourteenDaysAgo } },
        select: {
          id: true,
          invoiceNumber: true,
          total: true,
          createdAt: true,
          order: { select: { customer: { select: { name: true } } } },
        },
      }),
    ]);

    return {
      lowStockMaterials: materials.filter((m) => m.stockGrams <= m.reorderThresholdGrams),
      staleOrders,
      agingUnpaidInvoices: agingInvoices,
    };
  },

  async list_slicer_profiles() {
    return prisma.slicerProfile.findMany({ orderBy: { name: "asc" } });
  },

  async slice_order_item({
    orderItemId,
    slicerProfileId,
  }: {
    orderItemId: string;
    slicerProfileId: string;
  }) {
    const item = await prisma.orderItem.findUniqueOrThrow({ where: { id: orderItemId } });
    if (!item.modelFilePath) {
      throw new Error("This item has no uploaded model file — ask a human to upload one on the order page first.");
    }
    const profile = await prisma.slicerProfile.findUniqueOrThrow({ where: { id: slicerProfileId } });

    const result = await sliceModel(item.modelFilePath, GCODE_DIR, orderItemId, {
      layerHeightMm: profile.layerHeightMm,
      infillPercent: profile.infillPercent,
      nozzleDiameterMm: profile.nozzleDiameterMm,
      filamentDiameterMm: profile.filamentDiameterMm,
      filamentDensity: profile.filamentDensity,
      perimeters: profile.perimeters,
      supportsEnabled: profile.supportsEnabled,
    });

    return prisma.orderItem.update({
      where: { id: orderItemId },
      data: {
        slicerProfileId: profile.id,
        gcodePath: result.gcodePath,
        realWeightGrams: result.weightGrams,
        realPrintTimeMin: result.printTimeMin,
        slicedAt: new Date(),
      },
    });
  },

  async list_artifacts() {
    const artifacts = await listArtifacts();
    return artifacts.map((a) => ({
      id: a.id,
      title: a.title,
      filePath: a.filePath,
      language: a.language,
      latestVersionStatus: a.latestVersion?.status ?? null,
      pendingCount: a.pendingCount,
    }));
  },

  async get_artifact({ artifactId }: { artifactId: string }) {
    const artifact = await getArtifact(artifactId);
    if (!artifact) throw new Error("Artifact not found");
    return {
      id: artifact.id,
      title: artifact.title,
      filePath: artifact.filePath,
      language: artifact.language,
      versions: artifact.versions.map((v) => ({
        versionNumber: v.versionNumber,
        status: v.status,
        reason: v.reason,
        content: v.content,
      })),
    };
  },

  async create_artifact(args: {
    title: string;
    filePath: string;
    language?: string;
    content: string;
    reason?: string;
  }) {
    const { artifact, version, autonomous } = await createArtifact(args);
    return {
      artifactId: artifact.id,
      versionNumber: version.versionNumber,
      status: version.status,
      note: autonomous
        ? "Autonomous mode is on — written to disk immediately."
        : "Waiting for human approval on the Projects page before it's written to disk.",
    };
  },

  async revise_artifact(args: {
    artifactId: string;
    mode: "replace" | "patch";
    content?: string;
    oldString?: string;
    newString?: string;
    reason?: string;
  }) {
    const { version, autonomous } = await reviseArtifact(args);
    return {
      versionNumber: version.versionNumber,
      status: version.status,
      note: autonomous
        ? "Autonomous mode is on — written to disk immediately."
        : "Waiting for human approval on the Projects page before it's written to disk.",
    };
  },
};
