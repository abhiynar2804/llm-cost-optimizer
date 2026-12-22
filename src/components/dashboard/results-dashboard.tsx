import type { CostAnalysisResult } from "@/types";
import { LeverContributionChart } from "@/components/charts/lever-contribution-chart";
import { AssumptionsDisclosure } from "./assumptions-disclosure";
import { PerLineBreakdown } from "./per-line-breakdown";
import { SavingsHero } from "./savings-hero";
import { ThresholdBanner } from "./threshold-banner";

interface ResultsDashboardProps {
  analysis: CostAnalysisResult;
}

export function ResultsDashboard({ analysis }: ResultsDashboardProps) {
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

      <ThresholdBanner analysis={analysis} />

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
    </section>
  );
}
