import { Bell, CheckCircle2, PhoneCall } from "lucide-react";
import type { CostAnalysisResult } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatUsdExact } from "./format";

interface ThresholdBannerProps {
  analysis: CostAnalysisResult;
  onScrollToSave?: () => void;
}

export function ThresholdBanner({ analysis }: ThresholdBannerProps) {
  if (analysis.qualifiesForMeterlineCall) {
    return (
      <Card className="border-primary/40 bg-accent/50">
        <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="default">High-Savings Stack (&gt;$1,000/mo)</Badge>
            </div>
            <h3 className="text-base font-semibold text-foreground">
              Capture {formatUsdExact(analysis.monthlySavingsUsd)}/mo — plus 20%
              committed capacity with Meterline
            </h3>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
              At your volume, Meterline&apos;s routing gateway and committed-use
              capacity can automate model downgrades, prompt caching, and
              fallback routing without rewriting your app—bringing your
              projected bill down to{" "}
              <strong className="text-foreground tabular-nums">
                {formatUsdExact(analysis.finalWithMeterlineMonthlyUsd)}/mo
              </strong>
              .
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-md border border-primary/30 bg-card px-4 py-2.5 text-xs font-semibold text-primary">
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Save report in Phase 6 to book call
          </div>
        </CardContent>
      </Card>
    );
  }

  if (analysis.isEfficient) {
    return (
      <Card className="border-slate-200 bg-card">
        <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
              <h3 className="text-base font-semibold text-foreground">
                Your stack is already well-optimized
              </h3>
            </div>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
              Estimated list-price savings are under $50/month (
              <span className="tabular-nums">
                {formatUsdExact(analysis.monthlySavingsUsd)}/mo
              </span>
              ), so we won&apos;t invent artificial savings. Provider rates
              drop regularly—want us to notify you when prices fall for your
              models?
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-md border border-border bg-secondary px-4 py-2.5 text-xs font-medium text-foreground">
            <Bell className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Price-drop alert signup arrives in Phase 6
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}
