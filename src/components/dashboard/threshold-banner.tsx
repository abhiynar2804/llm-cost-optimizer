import { CheckCircle2, PhoneCall } from "lucide-react";
import type { CostAnalysisResult } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PriceAlertCard } from "@/components/forms/price-alert-card";
import { formatUsdExact } from "./format";

interface ThresholdBannerProps {
  analysis: CostAnalysisResult;
  reportSlug?: string;
}

export function ThresholdBanner({ analysis, reportSlug }: ThresholdBannerProps) {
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
          {!reportSlug ? (
            <Button asChild size="sm" className="shrink-0">
              <a href="#save-report">
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                Save &amp; request call
              </a>
            </Button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  if (analysis.isEfficient) {
    const trackedModels = Array.from(
      new Set(analysis.lines.map((line) => line.currentModelId))
    );

    return (
      <Card className="border-slate-200 bg-card">
        <CardContent className="flex flex-col justify-between gap-4 p-6 lg:flex-row lg:items-center">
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
            <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
              Estimated list-price savings are under $50/month (
              <span className="tabular-nums">
                {formatUsdExact(analysis.monthlySavingsUsd)}/mo
              </span>
              ), so we won&apos;t invent artificial savings. Tell me when prices
              drop for my stack:
            </p>
          </div>
          <PriceAlertCard
            trackedModels={trackedModels}
            reportSlug={reportSlug}
          />
        </CardContent>
      </Card>
    );
  }

  return null;
}
