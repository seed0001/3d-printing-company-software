import { requireAdmin } from "@/lib/auth-helpers";
import {
  getRevenueByDay,
  getOrdersByStatus,
  getMaterialCostByDay,
  getTopCustomers,
  getPrinterUtilization,
} from "@/lib/analytics/business";
import {
  getTokenUsageByDay,
  getCostByDay,
  getCostByModel,
  getCostByPurpose,
  getTTSUsageSummary,
  getTotalEstimatedSpend,
} from "@/lib/analytics/ai-usage";
import { RevenueChart, MaterialCostChart, TokenUsageChart, CostChart } from "./charts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">{value}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default async function AnalyticsPage() {
  await requireAdmin();

  const [
    revenueByDay,
    ordersByStatus,
    materialCostByDay,
    topCustomers,
    printerUtilization,
    tokenUsageByDay,
    costByDay,
    costByModel,
    costByPurpose,
    ttsUsage,
    totalSpend30d,
  ] = await Promise.all([
    getRevenueByDay(30),
    getOrdersByStatus(),
    getMaterialCostByDay(30),
    getTopCustomers(5),
    getPrinterUtilization(),
    getTokenUsageByDay(30),
    getCostByDay(30),
    getCostByModel(),
    getCostByPurpose(),
    getTTSUsageSummary(),
    getTotalEstimatedSpend(30),
  ]);

  const revenue30d = revenueByDay.reduce((sum, d) => sum + d.revenue, 0);
  const totalTokens30d = tokenUsageByDay.reduce((sum, d) => sum + d.prompt + d.completion, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Analytics</h1>

      <Tabs defaultValue="business">
        <TabsList>
          <TabsTrigger value="business">Business</TabsTrigger>
          <TabsTrigger value="ai">AI Usage & Costs</TabsTrigger>
        </TabsList>

        <TabsContent value="business" className="space-y-6 pt-4">
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Revenue (30 days)" value={`$${revenue30d.toFixed(2)}`} />
            <StatCard label="Total Orders" value={String(ordersByStatus.reduce((s, o) => s + o.count, 0))} />
            <StatCard
              label="Material Cost (30 days)"
              value={`$${materialCostByDay.reduce((s, d) => s + d.cost, 0).toFixed(2)}`}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Revenue, last 30 days</CardTitle>
            </CardHeader>
            <CardContent>
              <RevenueChart data={revenueByDay} />
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Material Cost Consumed</CardTitle>
              </CardHeader>
              <CardContent>
                <MaterialCostChart data={materialCostByDay} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Orders by Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {ordersByStatus.map((o) => (
                  <div key={o.status} className="flex items-center justify-between text-sm">
                    <Badge variant="secondary">{o.status}</Badge>
                    <span>{o.count}</span>
                  </div>
                ))}
                {ordersByStatus.length === 0 && (
                  <p className="text-sm text-muted-foreground">No orders yet.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top Customers</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topCustomers.map((c) => (
                      <TableRow key={c.name}>
                        <TableCell>{c.name}</TableCell>
                        <TableCell>${c.total.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                    {topCustomers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={2} className="text-center text-muted-foreground">
                          No paid invoices yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Printer Utilization</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Printer</TableHead>
                      <TableHead>Completed</TableHead>
                      <TableHead>Total Jobs</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {printerUtilization.map((p) => (
                      <TableRow key={p.name}>
                        <TableCell>{p.name}</TableCell>
                        <TableCell>{p.completedJobs}</TableCell>
                        <TableCell>{p.totalJobs}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="ai" className="space-y-6 pt-4">
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Estimated Spend (30 days)" value={`$${totalSpend30d.toFixed(4)}`} />
            <StatCard label="Tokens Used (30 days)" value={totalTokens30d.toLocaleString()} />
            <StatCard
              label="Voice (TTS) Usage"
              value={`$${ttsUsage.totalCost.toFixed(4)}`}
              sub={`${ttsUsage.totalBytes.toLocaleString()} bytes across ${ttsUsage.calls} calls`}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Estimated Cost, last 30 days</CardTitle>
            </CardHeader>
            <CardContent>
              <CostChart data={costByDay} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Token Usage, last 30 days</CardTitle>
            </CardHeader>
            <CardContent>
              <TokenUsageChart data={tokenUsageByDay} />
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Cost by Model</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Model</TableHead>
                      <TableHead>Calls</TableHead>
                      <TableHead>Tokens</TableHead>
                      <TableHead>Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {costByModel.map((m) => (
                      <TableRow key={m.model}>
                        <TableCell className="font-mono text-xs">{m.model}</TableCell>
                        <TableCell>{m.calls}</TableCell>
                        <TableCell>{m.tokens.toLocaleString()}</TableCell>
                        <TableCell>${m.cost.toFixed(4)}</TableCell>
                      </TableRow>
                    ))}
                    {costByModel.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                          No AI usage recorded yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Cost by Pass (Plan vs Execute)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {costByPurpose.map((p) => (
                  <div key={p.purpose} className="flex items-center justify-between text-sm">
                    <Badge variant="secondary">{p.purpose}</Badge>
                    <span>
                      {p.calls} calls · {p.tokens.toLocaleString()} tokens · ${p.cost.toFixed(4)}
                    </span>
                  </div>
                ))}
                {costByPurpose.length === 0 && (
                  <p className="text-sm text-muted-foreground">No AI usage recorded yet.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
