import { TrendingDown } from "lucide-react";
import type { CostAnalysisResult } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatUsd, formatUsdExact } from "./format";

interface SavingsHeroProps {
  analysis: CostAnalysisResult;
}

export function SavingsHero({ analysis }: SavingsHeroProps) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Current Monthly Spend
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {formatUsdExact(analysis.currentMonthlyUsd)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Published list rates ({analysis.lines.length} workload
              {analysis.lines.length === 1 ? "" : "s"})
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Optimized Monthly Spend
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {formatUsdExact(analysis.optimizedMonthlyUsd)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              After list-price optimization levers
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-300 bg-emerald-50/60">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
                Monthly Savings
              </p>
              <Badge variant="savings" className="tabular-nums">
                <TrendingDown className="h-3 w-3" aria-hidden="true" />
                {analysis.savingsPct.toFixed(1)}%
              </Badge>
            </div>
            <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-900 tabular-nums">
              {formatUsdExact(analysis.monthlySavingsUsd)}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              Verified list-price reductions
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-300 bg-emerald-50/60">
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
              Annual Savings
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-900 tabular-nums">
              {formatUsd(analysis.annualSavingsUsd)}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              12 × monthly list-price savings
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Clearly separated hypothetical Meterline 20% committed-capacity layer */}
      <div className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-slate-100/70 px-4 py-3 text-xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="bg-card text-[11px]">
            Optional · Hypothetical Commercial Offer
          </Badge>
          <span className="text-foreground">
            With Meterline&apos;s assumed flat <strong>20%</strong> committed-capacity
            discount on top: save an extra{" "}
            <strong className="tabular-nums">
              {formatUsdExact(analysis.committedCapacitySavingsUsd)}/mo
            </strong>{" "}
            (final spend{" "}
            <strong className="tabular-nums">
              {formatUsdExact(analysis.finalWithMeterlineMonthlyUsd)}/mo
            </strong>
            ).
          </span>
        </div>
        <span className="shrink-0 text-[11px] text-muted-foreground">
          Not a provider list price
        </span>
      </div>
    </div>
  );
}
