import { prisma } from "@/lib/prisma";
import { createSlicerProfile, deleteSlicerProfile } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function SlicerProfilesPage() {
  const profiles = await prisma.slicerProfile.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Slicer Profiles</h1>
        <p className="text-sm text-muted-foreground">
          Reusable PrusaSlicer settings — pick one per order item when slicing an uploaded model.
        </p>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Layer</TableHead>
              <TableHead>Infill</TableHead>
              <TableHead>Nozzle</TableHead>
              <TableHead>Filament</TableHead>
              <TableHead>Perimeters</TableHead>
              <TableHead>Supports</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {profiles.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell>{p.layerHeightMm} mm</TableCell>
                <TableCell>{p.infillPercent}%</TableCell>
                <TableCell>{p.nozzleDiameterMm} mm</TableCell>
                <TableCell>
                  {p.filamentDiameterMm} mm / {p.filamentDensity} g/cm³
                </TableCell>
                <TableCell>{p.perimeters}</TableCell>
                <TableCell>{p.supportsEnabled ? "Yes" : "No"}</TableCell>
                <TableCell>
                  <form action={deleteSlicerProfile}>
                    <input type="hidden" name="id" value={p.id} />
                    <Button type="submit" size="sm" variant="ghost" className="text-destructive">
                      Remove
                    </Button>
                  </form>
                </TableCell>
              </TableRow>
            ))}
            {profiles.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  No slicer profiles yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle className="text-base">Add Slicer Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createSlicerProfile} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required placeholder="e.g. PLA Standard 0.2mm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="layerHeightMm">Layer height (mm)</Label>
                <Input id="layerHeightMm" name="layerHeightMm" type="number" step="0.01" defaultValue={0.2} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="infillPercent">Infill (%)</Label>
                <Input id="infillPercent" name="infillPercent" type="number" defaultValue={15} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="nozzleDiameterMm">Nozzle diameter (mm)</Label>
                <Input id="nozzleDiameterMm" name="nozzleDiameterMm" type="number" step="0.01" defaultValue={0.4} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="perimeters">Perimeters</Label>
                <Input id="perimeters" name="perimeters" type="number" defaultValue={2} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="filamentDiameterMm">Filament diameter (mm)</Label>
                <Input
                  id="filamentDiameterMm"
                  name="filamentDiameterMm"
                  type="number"
                  step="0.01"
                  defaultValue={1.75}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="filamentDensity">Filament density (g/cm³)</Label>
                <Input
                  id="filamentDensity"
                  name="filamentDensity"
                  type="number"
                  step="0.01"
                  defaultValue={1.24}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="supportsEnabled" name="supportsEnabled" />
              <Label htmlFor="supportsEnabled" className="font-normal">
                Generate supports
              </Label>
            </div>
            <Button type="submit">Add Profile</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
