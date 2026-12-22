"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LeverSavingsBreakdown } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatUsdExact } from "@/components/dashboard/format";

interface LeverContributionChartProps {
  levers: LeverSavingsBreakdown;
}

interface ChartDatum {
  name: string;
  savingsUsd: number;
  fill: string;
  kind: string;
}

export function LeverContributionChart({
  levers,
}: LeverContributionChartProps) {
  const data: ChartDatum[] = [
    {
      name: "Downgrade",
      savingsUsd: levers.downgradeUsd,
      fill: "#047857",
      kind: "List price",
    },
    {
      name: "Routing",
      savingsUsd: levers.routingUsd,
      fill: "#0d9488",
      kind: "List price",
    },
    {
      name: "Caching",
      savingsUsd: levers.cachingUsd,
      fill: "#0284c7",
      kind: "List price",
    },
    {
      name: "Batch",
      savingsUsd: levers.batchUsd,
      fill: "#4f46e5",
      kind: "List price",
    },
    {
      name: "Meterline 20%*",
      savingsUsd: levers.committedCapacityUsd,
      fill: "#64748b",
      kind: "Hypothetical offer",
    },
  ];

  const hasAnySavings = data.some((d) => d.savingsUsd > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Monthly Savings by Optimization Lever
        </CardTitle>
        <CardDescription>
          Applied sequentially (Downgrade → Routing → Caching → Batch) so zero
          dollars are double-counted. *Meterline 20% is a hypothetical
          committed-capacity offer on remaining spend.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasAnySavings ? (
          <div className="flex h-56 items-center justify-center rounded-md border border-dashed border-border bg-background text-sm text-muted-foreground">
            No savings levers triggered for the current configuration.
          </div>
        ) : (
          <div className="h-72 w-full" aria-label="Savings contribution bar chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 12, right: 16, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#475569", fontSize: 12 }}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#475569", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `$${(val / 1000).toFixed(1)}k` : `$${val}`
                  }
                />
                <Tooltip
                  formatter={(value) => [
                    formatUsdExact(Number(value ?? 0)),
                    "Monthly savings",
                  ]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="savingsUsd" radius={[6, 6, 0, 0]} maxBarSize={64}>
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
