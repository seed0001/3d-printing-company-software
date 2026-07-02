"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

function shortDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function RevenueChart({ data }: { data: { date: string; revenue: number }[] }) {
  const config = { revenue: { label: "Revenue", color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="h-64 w-full">
      <AreaChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tickLine={false} axisLine={false} width={40} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => shortDate(String(v))} />} />
        <Area dataKey="revenue" type="monotone" fill="var(--color-revenue)" fillOpacity={0.25} stroke="var(--color-revenue)" />
      </AreaChart>
    </ChartContainer>
  );
}

export function MaterialCostChart({ data }: { data: { date: string; cost: number }[] }) {
  const config = { cost: { label: "Material Cost", color: "var(--chart-4)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="h-64 w-full">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tickLine={false} axisLine={false} width={40} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => shortDate(String(v))} />} />
        <Bar dataKey="cost" fill="var(--color-cost)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}

export function TokenUsageChart({
  data,
}: {
  data: { date: string; prompt: number; completion: number }[];
}) {
  const config = {
    prompt: { label: "Prompt tokens", color: "var(--chart-2)" },
    completion: { label: "Completion tokens", color: "var(--chart-3)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="h-64 w-full">
      <AreaChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tickLine={false} axisLine={false} width={40} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => shortDate(String(v))} />} />
        <Area dataKey="prompt" type="monotone" stackId="1" fill="var(--color-prompt)" fillOpacity={0.4} stroke="var(--color-prompt)" />
        <Area dataKey="completion" type="monotone" stackId="1" fill="var(--color-completion)" fillOpacity={0.4} stroke="var(--color-completion)" />
      </AreaChart>
    </ChartContainer>
  );
}

export function CostChart({ data }: { data: { date: string; cost: number }[] }) {
  const config = { cost: { label: "Estimated cost ($)", color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="h-64 w-full">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(v) => `$${v}`} />
        <ChartTooltip
          content={<ChartTooltipContent labelFormatter={(v) => shortDate(String(v))} formatter={(v) => `$${Number(v).toFixed(4)}`} />}
        />
        <Bar dataKey="cost" fill="var(--color-cost)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
