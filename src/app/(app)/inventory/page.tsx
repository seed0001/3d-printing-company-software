import { prisma } from "@/lib/prisma";
import { createMaterial, adjustStock, deleteMaterial } from "./actions";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const MATERIAL_TYPES = ["PLA", "PETG", "ABS", "TPU", "RESIN", "OTHER"] as const;

export default async function InventoryPage() {
  const materials = await prisma.material.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Inventory</h1>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Material</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Cost/kg</TableHead>
              <TableHead>Adjust</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {materials.map((m) => {
              const low = m.stockGrams <= m.reorderThresholdGrams;
              return (
                <TableRow key={m.id}>
                  <TableCell className="flex items-center gap-2">
                    {m.colorHex && (
                      <span
                        className="inline-block size-3 rounded-full border"
                        style={{ backgroundColor: m.colorHex }}
                      />
                    )}
                    {m.name}
                  </TableCell>
                  <TableCell>{m.type}</TableCell>
                  <TableCell>
                    <span className={low ? "text-destructive font-medium" : ""}>
                      {m.stockGrams.toFixed(0)}g
                    </span>
                    {low && (
                      <Badge variant="destructive" className="ml-2">
                        Low
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>${m.costPerKg.toFixed(2)}</TableCell>
                  <TableCell>
                    <form action={adjustStock} className="flex items-center gap-1">
                      <input type="hidden" name="id" value={m.id} />
                      <Input
                        name="deltaGrams"
                        type="number"
                        placeholder="+/- grams"
                        className="h-8 w-28"
                      />
                      <Button type="submit" size="sm" variant="outline">
                        Apply
                      </Button>
                    </form>
                  </TableCell>
                  <TableCell>
                    <form action={deleteMaterial}>
                      <input type="hidden" name="id" value={m.id} />
                      <Button type="submit" size="sm" variant="ghost" className="text-destructive">
                        Remove
                      </Button>
                    </form>
                  </TableCell>
                </TableRow>
              );
            })}
            {materials.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No materials yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle className="text-base">Add Material</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createMaterial} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="type">Type</Label>
                <Select name="type" defaultValue="PLA">
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MATERIAL_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="colorHex">Color</Label>
                <Input id="colorHex" name="colorHex" type="color" defaultValue="#000000" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="supplier">Supplier</Label>
                <Input id="supplier" name="supplier" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="costPerKg">Cost/kg ($)</Label>
                <Input id="costPerKg" name="costPerKg" type="number" step="0.01" defaultValue={20} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="stockGrams">Starting Stock (g)</Label>
                <Input id="stockGrams" name="stockGrams" type="number" defaultValue={0} />
              </div>
              <div className="space-y-1 col-span-2">
                <Label htmlFor="reorderThresholdGrams">Reorder Threshold (g)</Label>
                <Input
                  id="reorderThresholdGrams"
                  name="reorderThresholdGrams"
                  type="number"
                  defaultValue={200}
                />
              </div>
            </div>
            <Button type="submit">Add Material</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
