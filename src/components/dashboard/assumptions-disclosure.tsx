import { ExternalLink, Info } from "lucide-react";
import type { CostAnalysisResult } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AssumptionsDisclosureProps {
  analysis: CostAnalysisResult;
}

export function AssumptionsDisclosure({ analysis }: AssumptionsDisclosureProps) {
  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-primary" aria-hidden="true" />
          <CardTitle className="text-base">
            Methodology, Assumptions &amp; Verified Sources
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 text-xs text-muted-foreground md:grid-cols-2">
        <div className="space-y-3">
          <div>
            <h4 className="font-semibold text-foreground">
              Sequential Optimization Order (No Double-Counting)
            </h4>
            <ol className="mt-1.5 space-y-1">
              {analysis.leverOrder.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>
          <div>
            <h4 className="font-semibold text-foreground">Key Assumptions</h4>
            <ul className="mt-1.5 space-y-1">
              {analysis.assumptions.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <h4 className="font-semibold text-foreground">
              Verified Official Pricing Sources (Version{" "}
              {analysis.pricingMeta.pricingVersion})
            </h4>
            <ul className="mt-2 space-y-2">
              {analysis.pricingMeta.sources.map((src) => (
                <li
                  key={src.provider}
                  className="rounded-md border border-border bg-background px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {src.displayName}
                    </span>
                    <a
                      href={src.officialPricingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      Pricing page
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="mt-0.5 text-[11px]">
                    Checked {src.lastVerified}
                    {src.note ? ` · ${src.note}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-700">
            {analysis.pricingMeta.meterlineOfferDisclosure}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
