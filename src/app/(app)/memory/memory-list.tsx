import { deleteMemory } from "./actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Item = {
  id: string;
  content: string;
  createdAt: Date;
  embedding: string | null;
  score?: number;
};

export function MemoryList({ items, emptyLabel }: { items: Item[]; emptyLabel: string }) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="flex items-start justify-between gap-3 rounded-md border p-3 text-sm">
          <div className="space-y-1">
            <p>{item.content}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{new Date(item.createdAt).toLocaleString()}</span>
              {item.embedding && <Badge variant="outline">embedded</Badge>}
              {typeof item.score === "number" && (
                <Badge variant="secondary">match {(item.score * 100).toFixed(0)}%</Badge>
              )}
            </div>
          </div>
          <form action={deleteMemory}>
            <input type="hidden" name="id" value={item.id} />
            <Button type="submit" size="sm" variant="ghost" className="text-destructive">
              Forget
            </Button>
          </form>
        </div>
      ))}
      {items.length === 0 && <p className="text-sm text-muted-foreground">{emptyLabel}</p>}
    </div>
  );
}
