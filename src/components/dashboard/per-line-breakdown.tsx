"use client";

import { useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import type { WorkloadLineResult } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatUsdExact } from "./format";
import { TopAlternativesTable } from "./top-alternatives-table";

interface PerLineBreakdownProps {
  line: WorkloadLineResult;
  index: number;
}

export function PerLineBreakdown({ line, index }: PerLineBreakdownProps) {
  const [showTrace, setShowTrace] = useState(false);

  const hasChange = line.recommendedModelId !== line.currentModelId;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/70 bg-secondary/30 pb-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted-foreground">
                #{index + 1}
              </span>
              <h3 className="text-base font-semibold text-foreground">
                {line.workloadName}
              </h3>
              {line.monthlySavingsUsd > 0 ? (
                <Badge variant="savings" className="tabular-nums">
                  Save {formatUsdExact(line.monthlySavingsUsd)}/mo (
                  {line.savingsPct.toFixed(1)}%)
                </Badge>
              ) : (
                <Badge variant="secondary">Already lean</Badge>
              )}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {line.reason}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 text-right">
            <div>
              <p className="text-[11px] text-muted-foreground">Annual savings</p>
              <p className="text-base font-bold text-emerald-800 tabular-nums">
                {formatUsdExact(line.annualSavingsUsd)}/yr
              </p>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Current -> Recommended comparison strip */}
        <div className="grid gap-3 rounded-lg border border-border bg-background p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Current Setup
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {line.currentModelName}
            </p>
            <p className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
              {formatUsdExact(line.currentMonthlyUsd)} / mo
            </p>
          </div>

          <div className="hidden sm:flex sm:items-center sm:justify-center">
            <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-800">
              {hasChange ? "Recommended Setup" : "Optimized Setup"}
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {line.recommendedModelName}
              {line.routingSplitPct > 0 && line.routingTargetModelName ? (
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  (+ {line.routingSplitPct}% routed to {line.routingTargetModelName})
                </span>
              ) : null}
            </p>
            <p className="mt-0.5 text-sm font-bold text-emerald-800 tabular-nums">
              {formatUsdExact(line.optimizedMonthlyUsd)} / mo
            </p>
          </div>
        </div>

        {/* Per-lever quick chips */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-md border border-border px-3 py-2">
            <p className="text-[11px] text-muted-foreground">Downgrade</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {formatUsdExact(line.levers.downgradeUsd)}
            </p>
          </div>
          <div className="rounded-md border border-border px-3 py-2">
            <p className="text-[11px] text-muted-foreground">Routing</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {formatUsdExact(line.levers.routingUsd)}
            </p>
          </div>
          <div className="rounded-md border border-border px-3 py-2">
            <p className="text-[11px] text-muted-foreground">Caching</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {formatUsdExact(line.levers.cachingUsd)}
            </p>
          </div>
          <div className="rounded-md border border-border px-3 py-2">
            <p className="text-[11px] text-muted-foreground">Batch</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {formatUsdExact(line.levers.batchUsd)}
            </p>
          </div>
          <div className="col-span-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 sm:col-span-1">
            <p className="text-[11px] text-muted-foreground">Meterline 20%*</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-700 tabular-nums">
              {formatUsdExact(line.levers.committedCapacityUsd)}
            </p>
          </div>
        </div>

        {/* Top 3 alternative models comparison */}
        <TopAlternativesTable alternatives={line.topAlternatives} />

        {/* Expandable waterfall audit trace */}
        <div className="border-t border-border/70 pt-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setShowTrace((prev) => !prev)}
            aria-expanded={showTrace}
          >
            {showTrace ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                Hide step-by-step waterfall math
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                Inspect step-by-step waterfall math &amp; assumptions
              </>
            )}
          </Button>

          {showTrace ? (
            <div className="mt-3 space-y-2.5">
              {line.leverTraces.map((step) => (
                <div
                  key={step.lever}
                  className="rounded-md border border-border bg-background p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-primary">
                        Step {step.order}
                      </span>
                      <span className="font-semibold text-foreground">
                        {step.label}
                      </span>
                      {step.isHypothetical ? (
                        <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                          Hypothetical
                        </Badge>
                      ) : null}
                    </div>
                    <div className="font-mono text-[11px] text-foreground tabular-nums">
                      {formatUsdExact(step.spendBeforeUsd)} →{" "}
                      <span className="font-semibold text-emerald-800">
                        -{formatUsdExact(step.savingsUsd)}
                      </span>{" "}
                      → {formatUsdExact(step.spendAfterUsd)}
                    </div>
                  </div>
                  <p className="mt-1.5 text-muted-foreground">{step.summary}</p>
                  {step.limitations.length > 0 ? (
                    <ul className="mt-1.5 space-y-0.5 text-[11px] text-muted-foreground">
                      {step.limitations.map((lim, i) => (
                        <li key={i}>• {lim}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
