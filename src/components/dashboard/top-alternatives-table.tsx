import type { ModelAlternativeOption } from "@/types";
import { MODEL_TIER_LABELS } from "@/types";
import { Badge } from "@/components/ui/badge";
import { formatUsdExact } from "./format";

interface TopAlternativesTableProps {
  alternatives: ModelAlternativeOption[];
}

const QUALITY_LABELS: Record<1 | 2 | 3, string> = {
  3: "Tier 3 · Frontier",
  2: "Tier 2 · Mid",
  1: "Tier 1 · Efficient",
};

export function TopAlternativesTable({
  alternatives,
}: TopAlternativesTableProps) {
  if (alternatives.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Top {alternatives.length} Qualifying Model Options (Post-Cache &amp; Batch)
        </h4>
        <span className="text-[11px] text-muted-foreground">
          Excludes smart routing &amp; Meterline 20% for apples-to-apples comparison
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead className="bg-secondary/70 text-muted-foreground">
            <tr>
              <th className="px-3.5 py-2.5 font-medium">Model</th>
              <th className="px-3.5 py-2.5 font-medium">Quality Tier</th>
              <th className="px-3.5 py-2.5 text-right font-medium">Est. / mo</th>
              <th className="px-3.5 py-2.5 text-right font-medium">Savings</th>
              <th className="px-3.5 py-2.5 font-medium">Trade-off</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {alternatives.map((alt) => (
              <tr
                key={alt.modelId}
                className={alt.isRecommended ? "bg-emerald-50/40" : undefined}
              >
                <td className="px-3.5 py-3 align-top">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-foreground">
                      {alt.displayName}
                    </span>
                    {alt.isRecommended ? (
                      <Badge variant="savings" className="px-1.5 py-0 text-[10px]">
                        Recommended
                      </Badge>
                    ) : null}
                    {alt.isCurrent ? (
                      <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                        Current
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {alt.providerDisplayName} · {MODEL_TIER_LABELS[alt.tier]}
                  </p>
                </td>
                <td className="px-3.5 py-3 align-top whitespace-nowrap text-foreground">
                  {QUALITY_LABELS[alt.qualityScore]}
                </td>
                <td className="px-3.5 py-3 text-right align-top font-semibold text-foreground tabular-nums">
                  {formatUsdExact(alt.estimatedMonthlyUsd)}
                </td>
                <td className="px-3.5 py-3 text-right align-top tabular-nums">
                  {alt.savingsVsCurrentUsd > 0 ? (
                    <span className="font-semibold text-emerald-800">
                      -{formatUsdExact(alt.savingsVsCurrentUsd)} ({alt.savingsPct.toFixed(1)}%)
                    </span>
                  ) : (
                    <span className="text-muted-foreground">$0.00</span>
                  )}
                </td>
                <td className="px-3.5 py-3 align-top leading-relaxed text-muted-foreground">
                  {alt.tradeOff}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
