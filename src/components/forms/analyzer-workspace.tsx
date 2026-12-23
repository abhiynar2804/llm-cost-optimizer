"use client";

import { useMemo } from "react";
import { ArrowDown, Calculator, FileText, Plus, RotateCcw } from "lucide-react";
import { LIMITS } from "@/config/app";
import { usePersistedWorkloads } from "@/hooks/use-persisted-workloads";
import { analyzeWorkloads } from "@/lib/cost-engine";
import { createSampleWorkloadStack } from "@/lib/pricing/defaults";
import { workloadListSchema } from "@/lib/validation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import dynamic from "next/dynamic";
import { formatUsdExact } from "@/components/dashboard/format";
import { PlainEnglishIntake } from "./plain-english-intake";
import { WorkloadLineCard } from "./workload-line-card";

const ResultsDashboard = dynamic(
  () =>
    import("@/components/dashboard/results-dashboard").then(
      (mod) => mod.ResultsDashboard
    ),
  { ssr: false, loading: () => <div className="min-h-screen" /> }
);

function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function AnalyzerWorkspace() {
  const {
    workloads,
    hasHydrated,
    updateWorkload,
    addWorkload,
    duplicateWorkload,
    removeWorkload,
    replaceAllWorkloads,
    appendWorkloads,
    resetWorkloads,
  } = usePersistedWorkloads();

  const summary = useMemo(() => {
    const totalRequests = workloads.reduce(
      (sum, item) => sum + item.requestsPerMonth,
      0
    );
    const totalInputTokens = workloads.reduce(
      (sum, item) => sum + item.requestsPerMonth * item.avgInputTokens,
      0
    );
    const totalOutputTokens = workloads.reduce(
      (sum, item) => sum + item.requestsPerMonth * item.avgOutputTokens,
      0
    );
    const validation = workloadListSchema.safeParse(workloads);
    let analysis = null;
    if (validation.success) {
      try {
        analysis = analyzeWorkloads(validation.data);
      } catch {
        analysis = null;
      }
    }

    return {
      totalRequests,
      totalInputTokens,
      totalOutputTokens,
      isValid: validation.success,
      firstError: validation.success
        ? null
        : validation.error.issues[0]?.message ?? "Check your workload inputs.",
      analysis,
    };
  }, [workloads]);

  const canAddMore = workloads.length < LIMITS.maxWorkloadLines;

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <Badge variant="savings">No login required · Saved locally</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            LLM Workload Analyzer
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Describe your workloads in plain English or configure each line
            directly across 6 providers (18 verified models). Your inputs persist
            automatically across page reloads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => replaceAllWorkloads(createSampleWorkloadStack())}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Load sample stack
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetWorkloads}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      {/* Optional Plain-English AI Intake (with mandatory review + manual fallback) */}
      <PlainEnglishIntake
        onReplaceWorkloads={replaceAllWorkloads}
        onAppendWorkloads={appendWorkloads}
      />

      {/* Structured multi-line workload editor */}
      <section className="space-y-4" aria-labelledby="structured-workloads-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="structured-workloads-heading"
              className="text-lg font-semibold text-foreground"
            >
              Structured workloads ({workloads.length} / {LIMITS.maxWorkloadLines})
            </h2>
            <p className="text-xs text-muted-foreground">
              {hasHydrated
                ? "Changes are saved automatically in your browser."
                : "Restoring saved workloads..."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addWorkload}
            disabled={!canAddMore}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add workload line
          </Button>
        </div>

        <div className="space-y-4">
          {workloads.map((line, index) => (
            <WorkloadLineCard
              key={line.id}
              workload={line}
              index={index}
              canRemove={workloads.length > 1}
              onChange={updateWorkload}
              onDuplicate={canAddMore ? duplicateWorkload : undefined}
              onRemove={removeWorkload}
            />
          ))}
        </div>
      </section>

      {/* Live Cost Summary Bar + Jump to Results */}
      <Card className="border-primary/25 bg-accent/40">
        <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Calculator className="h-4 w-4 text-primary" aria-hidden="true" />
              Workload Volume Summary
              {summary.isValid ? (
                <Badge variant="savings">Inputs valid</Badge>
              ) : (
                <Badge variant="inferred">Fix inputs</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">
              {workloads.length} workload{workloads.length === 1 ? "" : "s"} ·{" "}
              {formatCompact(summary.totalRequests)} requests/mo ·{" "}
              {formatCompact(summary.totalInputTokens)} input tokens/mo ·{" "}
              {formatCompact(summary.totalOutputTokens)} output tokens/mo
            </p>
            {!summary.isValid && summary.firstError ? (
              <p className="text-xs font-medium text-amber-800">
                {summary.firstError}
              </p>
            ) : null}
          </div>

          {summary.analysis ? (
            <div className="flex flex-wrap items-center gap-4">
              <div className="text-left sm:text-right">
                <p className="text-xs text-muted-foreground">
                  Estimated monthly savings
                </p>
                <p className="text-lg font-bold text-emerald-800 tabular-nums">
                  {formatUsdExact(summary.analysis.monthlySavingsUsd)} / mo
                </p>
              </div>
              <Button asChild size="sm">
                <a href="#results-dashboard">
                  View full report
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Results Dashboard (deterministic live calculation, no email wall) */}
      {summary.analysis ? (
        <ResultsDashboard analysis={summary.analysis} workloads={workloads} />
      ) : null}
    </div>
  );
}
