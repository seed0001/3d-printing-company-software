import { notFound } from "next/navigation";
import { getArtifact } from "@/lib/projects/artifacts";
import { approveVersionAction, rejectVersionAction, archiveArtifactAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  APPROVED: "default",
  PENDING: "secondary",
  REJECTED: "destructive",
};

export default async function ArtifactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const artifact = await getArtifact(id);
  if (!artifact) notFound();

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{artifact.title}</h1>
          <p className="font-mono text-xs text-muted-foreground">{artifact.filePath}</p>
        </div>
        <form action={archiveArtifactAction}>
          <input type="hidden" name="id" value={artifact.id} />
          <Button type="submit" variant="destructive" size="sm">
            Delete Artifact
          </Button>
        </form>
      </div>

      <div className="space-y-4">
        {artifact.versions.map((v) => (
          <Card key={v.id}>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-medium">v{v.versionNumber}</span>
                  <Badge variant={statusVariant[v.status] ?? "outline"}>{v.status}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {new Date(v.createdAt).toLocaleString()}
                  </span>
                </div>
                {v.status === "PENDING" && (
                  <div className="flex gap-2">
                    <form action={rejectVersionAction}>
                      <input type="hidden" name="versionId" value={v.id} />
                      <input type="hidden" name="artifactId" value={artifact.id} />
                      <Button type="submit" size="sm" variant="outline">
                        Reject
                      </Button>
                    </form>
                    <form action={approveVersionAction}>
                      <input type="hidden" name="versionId" value={v.id} />
                      <input type="hidden" name="artifactId" value={artifact.id} />
                      <Button type="submit" size="sm">
                        Approve
                      </Button>
                    </form>
                  </div>
                )}
              </div>
              {v.reason && <p className="text-sm text-muted-foreground">{v.reason}</p>}
              <pre className="max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs">
                <code>{v.content}</code>
              </pre>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
