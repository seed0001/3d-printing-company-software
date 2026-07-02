import { prisma } from "@/lib/prisma";
import { JobCard } from "./job-card";

export default async function QueuePage() {
  const [jobs, printers] = await Promise.all([
    prisma.printJob.findMany({
      where: { status: { in: ["QUEUED", "PRINTING", "FAILED"] } },
      orderBy: { createdAt: "asc" },
      include: {
        orderItem: { include: { order: { include: { customer: true } } } },
      },
    }),
    prisma.printer.findMany({ orderBy: { name: "asc" } }),
  ]);

  const columns = [
    { status: "QUEUED" as const, label: "Queued" },
    { status: "PRINTING" as const, label: "Printing" },
    { status: "FAILED" as const, label: "Failed" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Print Queue</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((col) => {
          const colJobs = jobs.filter((j) => j.status === col.status);
          return (
            <div key={col.status} className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">
                {col.label} ({colJobs.length})
              </h2>
              <div className="space-y-3">
                {colJobs.map((job) => (
                  <JobCard key={job.id} job={job} printers={printers} />
                ))}
                {colJobs.length === 0 && (
                  <p className="text-sm text-muted-foreground">No jobs.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
