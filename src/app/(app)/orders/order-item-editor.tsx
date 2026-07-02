"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2 } from "lucide-react";

type Material = { id: string; name: string };

export type Row = {
  description: string;
  quantity: number;
  materialId: string | null;
  estWeightGrams: number | null;
  estPrintTimeMin: number | null;
  unitPrice: number;
};

const emptyRow: Row = {
  description: "",
  quantity: 1,
  materialId: null,
  estWeightGrams: null,
  estPrintTimeMin: null,
  unitPrice: 0,
};

export function OrderItemEditor({ materials }: { materials: Material[] }) {
  const [rows, setRows] = useState<Row[]>([{ ...emptyRow }]);

  function update(index: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name="items" value={JSON.stringify(rows)} />
      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-12 gap-2 items-end rounded-md border p-3">
            <div className="col-span-4 space-y-1">
              <label className="text-xs text-muted-foreground">Description</label>
              <Input
                value={row.description}
                onChange={(e) => update(i, { description: e.target.value })}
                placeholder="e.g. Phone stand"
              />
            </div>
            <div className="col-span-1 space-y-1">
              <label className="text-xs text-muted-foreground">Qty</label>
              <Input
                type="number"
                min={1}
                value={row.quantity}
                onChange={(e) => update(i, { quantity: Number(e.target.value) })}
              />
            </div>
            <div className="col-span-3 space-y-1">
              <label className="text-xs text-muted-foreground">Material</label>
              <Select
                value={row.materialId ?? "none"}
                onValueChange={(v) => update(i, { materialId: v === "none" ? null : v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {materials.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-1 space-y-1">
              <label className="text-xs text-muted-foreground">Grams</label>
              <Input
                type="number"
                value={row.estWeightGrams ?? ""}
                onChange={(e) =>
                  update(i, { estWeightGrams: e.target.value ? Number(e.target.value) : null })
                }
              />
            </div>
            <div className="col-span-2 space-y-1">
              <label className="text-xs text-muted-foreground">Unit Price ($)</label>
              <Input
                type="number"
                step="0.01"
                value={row.unitPrice}
                onChange={(e) => update(i, { unitPrice: Number(e.target.value) })}
              />
            </div>
            <div className="col-span-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeRow(i)}
                disabled={rows.length === 1}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" onClick={() => setRows((r) => [...r, { ...emptyRow }])}>
        Add Line Item
      </Button>
    </div>
  );
}
