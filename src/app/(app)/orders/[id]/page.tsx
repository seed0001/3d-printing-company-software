import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateOrderStatus, updateOrderDetails, deleteOrder } from "../actions";
import { generateInvoiceFromOrder } from "../../invoices/actions";
import { SlicingPanel } from "./slicing-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [order, slicerProfiles] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        items: { include: { material: true, printJob: { include: { printer: true } } } },
        invoice: true,
      },
    }),
    prisma.slicerProfile.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!order) notFound();

  const subtotal = order.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Order #{order.id.slice(-6)}</h1>
          <Link href={`/customers/${order.customer.id}`} className="text-sm text-muted-foreground hover:underline">
            {order.customer.name}
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <form action={updateOrderStatus} className="flex items-center gap-2">
            <input type="hidden" name="id" value={order.id} />
            <Select name="status" defaultValue={order.status}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="submit" size="sm" variant="outline">
              Update
            </Button>
          </form>
          <form action={deleteOrder}>
            <input type="hidden" name="id" value={order.id} />
            <Button variant="destructive" size="sm" type="submit">
              Delete
            </Button>
          </form>
        </div>
      </div>

      <form action={updateOrderDetails} className="grid grid-cols-2 gap-4 max-w-lg">
        <input type="hidden" name="id" value={order.id} />
        <div className="space-y-2">
          <Label htmlFor="dueDate">Due Date</Label>
          <Input
            id="dueDate"
            name="dueDate"
            type="date"
            defaultValue={order.dueDate ? order.dueDate.toISOString().slice(0, 10) : ""}
          />
        </div>
        <div className="col-span-2 space-y-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" name="notes" defaultValue={order.notes ?? ""} />
        </div>
        <Button type="submit" size="sm" variant="outline">
          Save
        </Button>
      </form>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Line Items</h2>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Material</TableHead>
                <TableHead>Unit Price</TableHead>
                <TableHead>Print Job</TableHead>
                <TableHead>Slicing</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{item.material?.name ?? "—"}</TableCell>
                  <TableCell>${item.unitPrice.toFixed(2)}</TableCell>
                  <TableCell>
                    {item.printJob ? (
                      <Badge variant="secondary">
                        {item.printJob.status}
                        {item.printJob.printer ? ` · ${item.printJob.printer.name}` : ""}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <SlicingPanel item={item} profiles={slicerProfiles} />
                      {item.slicedAt && (
                        <p className="text-xs text-muted-foreground">
                          {item.realWeightGrams?.toFixed(1)}g · {item.realPrintTimeMin}min
                        </p>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-right text-sm text-muted-foreground">
          Subtotal: <span className="font-medium text-foreground">${subtotal.toFixed(2)}</span>
        </p>
      </div>

      <div className="flex items-center gap-3">
        {order.invoice ? (
          <Button asChild variant="outline">
            <Link href={`/invoices/${order.invoice.id}`}>View Invoice</Link>
          </Button>
        ) : (
          <form action={generateInvoiceFromOrder}>
            <input type="hidden" name="orderId" value={order.id} />
            <Button type="submit">Generate Invoice</Button>
          </form>
        )}
      </div>
    </div>
  );
}
