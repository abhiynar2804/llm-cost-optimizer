import type { CostAnalysisResult, WorkloadLineInput } from "@/types";
import { LeverContributionChart } from "@/components/charts/lever-contribution-chart";
import { LeadCaptureCard } from "@/components/forms/lead-capture-card";
import { AssumptionsDisclosure } from "./assumptions-disclosure";
import { PerLineBreakdown } from "./per-line-breakdown";
import { SavingsHero } from "./savings-hero";
import { ThresholdBanner } from "./threshold-banner";

interface ResultsDashboardProps {
  analysis: CostAnalysisResult;
  /** Provided on /analyzer so users can save & share after viewing results. */
  workloads?: WorkloadLineInput[];
  /** Provided on /report/[slug] public pages. */
  reportSlug?: string;
}

export function ResultsDashboard({
  analysis,
  workloads,
  reportSlug,
}: ResultsDashboardProps) {
  return (
    <section
      id="results-dashboard"
      className="space-y-6 border-t border-border pt-8"
      aria-labelledby="results-heading"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="results-heading"
            className="text-2xl font-bold tracking-tight text-foreground"
          >
            Cost Optimization Report
          </h2>
          <p className="text-xs text-muted-foreground">
            Calculated deterministically from official provider pricing (
            {analysis.pricingVersion}).
          </p>
        </div>
      </div>

      <SavingsHero analysis={analysis} />

      <ThresholdBanner analysis={analysis} reportSlug={reportSlug} />

      <LeverContributionChart levers={analysis.leverTotals} />

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">
          Per-Workload Breakdown &amp; Top Alternatives
        </h3>
        {analysis.lines.map((line, index) => (
          <PerLineBreakdown
            key={line.workloadId}
            line={line}
            index={index}
          />
        ))}
      </div>

      <AssumptionsDisclosure analysis={analysis} />

      {workloads && !reportSlug ? (
        <LeadCaptureCard
          workloads={workloads}
          annualSavingsUsd={analysis.annualSavingsUsd}
          qualifiesForMeterlineCall={analysis.qualifiesForMeterlineCall}
          isEfficient={analysis.isEfficient}
        />
      ) : null}
    </section>
  );
}
