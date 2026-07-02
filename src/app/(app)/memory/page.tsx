import { prisma } from "@/lib/prisma";
import { listMemories, searchMemories } from "@/lib/ai/memory";
import { clearUserProfile, clearBusinessProfile } from "./actions";
import { MemoryList } from "./memory-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default async function MemoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const [shortTerm, longTerm, episodic, users, businessProfile] = await Promise.all([
    listMemories("SHORT_TERM"),
    listMemories("LONG_TERM"),
    q ? searchMemories(q, "EPISODIC", 10) : listMemories("EPISODIC"),
    prisma.user.findMany({ orderBy: { name: "asc" }, include: { profileMemory: true } }),
    prisma.businessProfileMemory.findUnique({ where: { id: "singleton" } }),
  ]);

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Memory</h1>
        <p className="text-sm text-muted-foreground">
          What the assistant has learned on its own — it writes these as it works (via its remember, recall, and
          profile tools). This page is a window into that memory, not a place to author it; you can only forget
          entries that are wrong or stale.
        </p>
      </div>

      <Tabs defaultValue={q ? "episodic" : "short"}>
        <TabsList>
          <TabsTrigger value="short">Short-term</TabsTrigger>
          <TabsTrigger value="long">Long-term</TabsTrigger>
          <TabsTrigger value="episodic">Episodic</TabsTrigger>
          <TabsTrigger value="user">User Profiles</TabsTrigger>
          <TabsTrigger value="business">Business Profile</TabsTrigger>
        </TabsList>

        <TabsContent value="short" className="pt-4">
          <MemoryList items={shortTerm} emptyLabel="Nothing short-term yet — the assistant hasn't noted anything for the current context." />
        </TabsContent>

        <TabsContent value="long" className="pt-4">
          <MemoryList items={longTerm} emptyLabel="No durable facts yet — the assistant saves these as it learns things worth keeping." />
        </TabsContent>

        <TabsContent value="episodic" className="space-y-4 pt-4">
          <form className="max-w-md">
            <Input name="q" defaultValue={q} placeholder="Semantic search past episodes..." />
          </form>
          <MemoryList
            items={episodic}
            emptyLabel={q ? "No matching episodes found." : "No episodes recorded yet."}
          />
        </TabsContent>

        <TabsContent value="user" className="pt-4">
          <div className="space-y-4">
            {users.map((u) => (
              <Card key={u.id}>
                <CardContent className="space-y-2 pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">
                        {u.name} <span className="text-xs text-muted-foreground">({u.email})</span>
                      </p>
                      <p className="mt-1 text-sm">
                        {u.profileMemory?.content || (
                          <span className="text-muted-foreground">
                            The assistant hasn&apos;t learned anything about this person yet.
                          </span>
                        )}
                      </p>
                    </div>
                    {u.profileMemory && (
                      <form action={clearUserProfile}>
                        <input type="hidden" name="userId" value={u.id} />
                        <Button type="submit" size="sm" variant="ghost" className="text-destructive shrink-0">
                          Forget
                        </Button>
                      </form>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="business" className="pt-4">
          <Card>
            <CardContent className="space-y-3 pt-4">
              <p className="text-sm whitespace-pre-wrap">
                {businessProfile?.content || (
                  <span className="text-muted-foreground">
                    The assistant doesn&apos;t know anything about the business yet — tell it things like your
                    hours, specialties, or policies in chat and it will remember them here.
                  </span>
                )}
              </p>
              {businessProfile && (
                <form action={clearBusinessProfile}>
                  <Button type="submit" size="sm" variant="ghost" className="text-destructive">
                    Forget
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
