import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUSES = [
  "QUOTE",
  "CONFIRMED",
  "PRINTING",
  "POST_PROCESSING",
  "READY",
  "DELIVERED",
  "CANCELLED",
] as const;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;

  const orders = await prisma.order.findMany({
    where: status ? { status: status as (typeof STATUSES)[number] } : undefined,
    orderBy: { createdAt: "desc" },
    include: { customer: true, items: true },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <Button asChild>
          <Link href="/orders/new">New Order</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/orders">
          <Badge variant={!status ? "default" : "outline"}>All</Badge>
        </Link>
        {STATUSES.map((s) => (
          <Link key={s} href={`/orders?status=${s}`}>
            <Badge variant={status === s ? "default" : "outline"}>{s}</Badge>
          </Link>
        ))}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Due</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>
                  <Link href={`/orders/${o.id}`} className="font-medium hover:underline">
                    #{o.id.slice(-6)}
                  </Link>
                </TableCell>
                <TableCell>{o.customer.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{o.status}</Badge>
                </TableCell>
                <TableCell>{o.items.length}</TableCell>
                <TableCell>{o.dueDate ? new Date(o.dueDate).toLocaleDateString() : "—"}</TableCell>
              </TableRow>
            ))}
            {orders.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  No orders found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
