import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function DashboardPage() {
  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [activeJobs, printers, lowStockMaterials, dueSoonOrders, paidInvoicesThisMonth] =
    await Promise.all([
      prisma.printJob.findMany({
        where: { status: { in: ["QUEUED", "PRINTING"] } },
        include: { orderItem: { include: { order: { include: { customer: true } } } }, printer: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.printer.findMany({ orderBy: { name: "asc" } }),
      prisma.material.findMany(),
      prisma.order.findMany({
        where: {
          dueDate: { lte: weekFromNow, gte: now },
          status: { notIn: ["DELIVERED", "CANCELLED"] },
        },
        include: { customer: true },
        orderBy: { dueDate: "asc" },
      }),
      prisma.invoice.findMany({
        where: { status: "PAID", paidAt: { gte: monthStart } },
      }),
    ]);

  const lowStock = lowStockMaterials.filter((m) => m.stockGrams <= m.reorderThresholdGrams);
  const revenueThisMonth = paidInvoicesThisMonth.reduce((sum, i) => sum + i.total, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Active Print Jobs</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{activeJobs.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Orders Due (7 days)</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{dueSoonOrders.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Low Stock Materials</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{lowStock.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Revenue (this month)</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            ${revenueThisMonth.toFixed(2)}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Printer Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {printers.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span>{p.name}</span>
                <Badge variant={p.status === "PRINTING" ? "default" : "secondary"}>{p.status}</Badge>
              </div>
            ))}
            {printers.length === 0 && (
              <p className="text-sm text-muted-foreground">No printers yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Low Stock Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {lowStock.map((m) => (
              <div key={m.id} className="flex items-center justify-between text-sm">
                <span>{m.name}</span>
                <span className="text-destructive font-medium">{m.stockGrams.toFixed(0)}g left</span>
              </div>
            ))}
            {lowStock.length === 0 && (
              <p className="text-sm text-muted-foreground">All materials well stocked.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Orders Due Soon</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {dueSoonOrders.map((o) => (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className="flex items-center justify-between text-sm hover:underline"
              >
                <span>
                  {o.customer.name} · #{o.id.slice(-6)}
                </span>
                <span className="text-muted-foreground">
                  {o.dueDate ? new Date(o.dueDate).toLocaleDateString() : ""}
                </span>
              </Link>
            ))}
            {dueSoonOrders.length === 0 && (
              <p className="text-sm text-muted-foreground">Nothing due this week.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Active Print Jobs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {activeJobs.map((job) => (
              <Link
                key={job.id}
                href={`/orders/${job.orderItem.order.id}`}
                className="flex items-center justify-between text-sm hover:underline"
              >
                <span>{job.orderItem.description}</span>
                <Badge variant="secondary">
                  {job.status}
                  {job.printer ? ` · ${job.printer.name}` : ""}
                </Badge>
              </Link>
            ))}
            {activeJobs.length === 0 && (
              <p className="text-sm text-muted-foreground">No active jobs.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
