import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { listArtifacts } from "@/lib/projects/artifacts";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ProjectsPage() {
  const [artifacts, settings] = await Promise.all([
    listArtifacts(),
    prisma.settings.findUnique({ where: { id: "singleton" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Projects</h1>
        <p className="text-sm text-muted-foreground">
          Code, sites, and documents the assistant has built in its sandboxed workspace — separate from this
          shop app entirely.{" "}
          {settings?.autonomousProjectWrites ? (
            <span className="text-foreground font-medium">Autonomous mode is ON — changes write immediately.</span>
          ) : (
            "Every change waits here for approval before it's written to disk."
          )}
        </p>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Path</TableHead>
              <TableHead>Language</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {artifacts.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  <Link href={`/projects/${a.id}`} className="font-medium hover:underline">
                    {a.title}
                  </Link>
                </TableCell>
                <TableCell className="font-mono text-xs">{a.filePath}</TableCell>
                <TableCell>{a.language ?? "—"}</TableCell>
                <TableCell>
                  {a.pendingCount > 0 ? (
                    <Badge variant="secondary">{a.pendingCount} pending</Badge>
                  ) : (
                    <Badge variant="outline">{a.latestVersion?.status ?? "—"}</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {artifacts.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No artifacts yet — ask the assistant to build something.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
