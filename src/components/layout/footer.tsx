import Link from "next/link";
import { Gauge } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { PageContainer } from "./page-container";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <PageContainer className="py-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-foreground">
              <span className="flex h-6 w-6 items-center justify-center rounded bg-primary text-primary-foreground">
                <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold">{APP_CONFIG.name}</span>
              <span className="text-xs text-muted-foreground">
                by {APP_CONFIG.parentBrand}
              </span>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              Deterministic LLM cost analysis grounded in published provider
              pricing. No login required; private details are never shown on
              shared reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
            <Link href="/analyzer" className="hover:text-foreground">
              Cost Analyzer
            </Link>
            <Link href="/#levers" className="hover:text-foreground">
              Methodology
            </Link>
            <Link href="/#faq" className="hover:text-foreground">
              Privacy &amp; FAQ
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6 text-xs text-muted-foreground">
          Built for the {APP_CONFIG.parentBrand} LLM Cost Optimizer assignment.
          Meterline is a fictional company created for this assessment.
        </div>
      </PageContainer>
    </footer>
  );
}
