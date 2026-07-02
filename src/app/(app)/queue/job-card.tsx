import Link from "next/link";
import {
  assignPrintJob,
  startPrintJob,
  completePrintJob,
  failPrintJob,
  requeuePrintJob,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Job = {
  id: string;
  status: "QUEUED" | "PRINTING" | "COMPLETED" | "FAILED";
  printerId: string | null;
  orderItem: {
    description: string;
    quantity: number;
    estWeightGrams: number | null;
    order: { id: string; customer: { name: string } };
  };
};

export function JobCard({
  job,
  printers,
}: {
  job: Job;
  printers: { id: string; name: string }[];
}) {
  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        <div>
          <Link href={`/orders/${job.orderItem.order.id}`} className="font-medium hover:underline">
            {job.orderItem.description}
          </Link>
          <p className="text-xs text-muted-foreground">
            {job.orderItem.order.customer.name} · Qty {job.orderItem.quantity}
          </p>
        </div>

        {job.status === "QUEUED" && (
          <>
            <form action={assignPrintJob} className="flex items-center gap-2">
              <input type="hidden" name="jobId" value={job.id} />
              <Select name="printerId" defaultValue={job.printerId ?? undefined}>
                <SelectTrigger className="h-8 flex-1">
                  <SelectValue placeholder="Assign printer" />
                </SelectTrigger>
                <SelectContent>
                  {printers.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" size="sm" variant="outline">
                Assign
              </Button>
            </form>
            <form action={startPrintJob}>
              <input type="hidden" name="jobId" value={job.id} />
              <Button type="submit" size="sm" className="w-full" disabled={!job.printerId}>
                Start Print
              </Button>
            </form>
          </>
        )}

        {job.status === "PRINTING" && (
          <>
            <form action={completePrintJob} className="space-y-2">
              <input type="hidden" name="jobId" value={job.id} />
              <Input
                name="filamentUsedGrams"
                type="number"
                step="0.1"
                placeholder="Grams used"
                defaultValue={job.orderItem.estWeightGrams ?? ""}
                className="h-8"
              />
              <Button type="submit" size="sm" className="w-full">
                Mark Complete
              </Button>
            </form>
            <form action={failPrintJob} className="flex items-center gap-2">
              <input type="hidden" name="jobId" value={job.id} />
              <Input name="notes" placeholder="Failure reason" className="h-8" />
              <Button type="submit" size="sm" variant="destructive">
                Fail
              </Button>
            </form>
          </>
        )}

        {job.status === "FAILED" && (
          <form action={requeuePrintJob}>
            <input type="hidden" name="jobId" value={job.id} />
            <Button type="submit" size="sm" variant="outline" className="w-full">
              Requeue
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
