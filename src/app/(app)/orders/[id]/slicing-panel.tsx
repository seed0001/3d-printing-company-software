"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SlicerProfile = { id: string; name: string };

type Item = {
  id: string;
  modelFileName: string | null;
  slicerProfileId: string | null;
  realWeightGrams: number | null;
  realPrintTimeMin: number | null;
  slicedAt: Date | null;
};

export function SlicingPanel({ item, profiles }: { item: Item; profiles: SlicerProfile[] }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slicing, setSlicing] = useState(false);
  const [profileId, setProfileId] = useState(item.slicerProfileId ?? profiles[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState(item.modelFileName);

  async function handleUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/orders/items/${item.id}/upload`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed");
        return;
      }
      setFileName(data.fileName);
      router.refresh();
    } catch {
      setError("Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSlice() {
    if (!profileId) {
      setError("Pick a slicer profile first.");
      return;
    }
    setSlicing(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/items/${item.id}/slice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slicerProfileId: profileId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Slicing failed");
        return;
      }
      router.refresh();
    } catch {
      setError("Slicing failed.");
    } finally {
      setSlicing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          {item.slicedAt ? "Sliced" : fileName ? "Ready to slice" : "Upload model"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Slice model</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".stl,.3mf,.obj"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
              }}
            />
            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              {uploading ? "Uploading..." : fileName ? "Replace model file" : "Upload model file"}
            </Button>
            {fileName && <p className="text-sm text-muted-foreground">Current: {fileName}</p>}
          </div>

          {profiles.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No slicer profiles yet — create one under Slicer Profiles first.
            </p>
          ) : (
            <div className="space-y-2">
              <Select value={profileId} onValueChange={setProfileId}>
                <SelectTrigger>
                  <SelectValue placeholder="Slicer profile" />
                </SelectTrigger>
                <SelectContent>
                  {profiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" onClick={handleSlice} disabled={!fileName || slicing} className="w-full">
                {slicing ? "Slicing..." : "Slice"}
              </Button>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          {item.slicedAt && (
            <div className="space-y-2 rounded-md border p-3 text-sm">
              <div className="flex items-center gap-2">
                <Badge>Real weight: {item.realWeightGrams?.toFixed(1)} g</Badge>
                <Badge variant="secondary">Real time: {item.realPrintTimeMin} min</Badge>
              </div>
              <a
                href={`/api/orders/items/${item.id}/gcode`}
                className="text-sm text-primary underline"
                download
              >
                Download G-code
              </a>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
