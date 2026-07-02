import { prisma } from "@/lib/prisma";
import { createPrinter, updatePrinterStatus, updatePrinterNotes, deletePrinter } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUSES = ["IDLE", "PRINTING", "MAINTENANCE", "OFFLINE"] as const;

const statusVariant: Record<(typeof STATUSES)[number], "default" | "secondary" | "destructive" | "outline"> = {
  IDLE: "secondary",
  PRINTING: "default",
  MAINTENANCE: "outline",
  OFFLINE: "destructive",
};

export default async function PrintersPage() {
  const printers = await prisma.printer.findMany({
    orderBy: { name: "asc" },
    include: { jobs: { where: { status: "PRINTING" } } },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Printers</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {printers.map((printer) => (
          <Card key={printer.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">{printer.name}</CardTitle>
              <Badge variant={statusVariant[printer.status]}>{printer.status}</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">{printer.model ?? "No model set"}</p>

              <form action={updatePrinterStatus} className="flex items-center gap-2">
                <input type="hidden" name="id" value={printer.id} />
                <Select name="status" defaultValue={printer.status}>
                  <SelectTrigger className="h-8 flex-1">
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
                  Set
                </Button>
              </form>

              <form action={updatePrinterNotes} className="flex items-center gap-2">
                <input type="hidden" name="id" value={printer.id} />
                <Input name="notes" defaultValue={printer.notes ?? ""} placeholder="Notes" className="h-8" />
                <Button type="submit" size="sm" variant="outline">
                  Save
                </Button>
              </form>

              <form action={deletePrinter}>
                <input type="hidden" name="id" value={printer.id} />
                <Button type="submit" size="sm" variant="ghost" className="text-destructive">
                  Remove
                </Button>
              </form>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="max-w-sm">
        <CardHeader>
          <CardTitle className="text-base">Add Printer</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createPrinter} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="model">Model</Label>
              <Input id="model" name="model" />
            </div>
            <Button type="submit">Add Printer</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
