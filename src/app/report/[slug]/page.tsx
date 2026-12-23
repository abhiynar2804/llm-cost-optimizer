import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { getPublicReportBySlug } from "@/lib/db/report-queries";
import { getCanonicalAppUrl } from "@/lib/db/slug";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";
import { ResultsDashboard } from "@/components/dashboard/results-dashboard";
import { ShareBar } from "@/components/dashboard/share-bar";
import { formatUsd } from "@/components/dashboard/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  let report = null;
  try {
    report = await getPublicReportBySlug(slug);
  } catch {
    report = null;
  }

  if (!report) {
    return {
      title: "Report Not Found",
    };
  }

  const title = report.isEfficient
    ? `Already Well-Optimized LLM Stack — ${APP_CONFIG.name}`
    : `Save ${formatUsd(report.annualSavingsUsd)}/yr on LLM API Spend — ${APP_CONFIG.name}`;
  const description = report.isEfficient
    ? `Public LLM cost audit across ${report.workloads.length} workload(s). Verified list-price savings under $50/mo.`
    : `Public LLM cost audit: ${formatUsd(report.currentMonthlyUsd)}/mo → ${formatUsd(report.optimizedMonthlyUsd)}/mo (${formatUsd(report.monthlySavingsUsd)}/mo savings) with zero double-counting.`;

  const canonicalUrl = `${getCanonicalAppUrl()}/report/${report.slug}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: APP_CONFIG.name,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicReportPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const report = await getPublicReportBySlug(slug);

  if (!report) {
    notFound();
  }

  const shareUrl = `${getCanonicalAppUrl()}/report/${report.slug}`;

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="savings">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Public Shareable Report (Private info stripped)
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              Pricing v{report.pricingVersion}
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            LLM Spend Optimization Snapshot
          </h1>
          <p className="text-xs text-muted-foreground">
            Shared snapshot of {report.workloads.length} workload
            {report.workloads.length === 1 ? "" : "s"}. Email and company name
            are never displayed on public URLs.
          </p>
        </div>

        <ShareBar
          url={shareUrl}
          annualSavingsUsd={report.annualSavingsUsd}
          isEfficient={report.isEfficient}
        />
      </div>

      <ResultsDashboard analysis={report.results} reportSlug={report.slug} />

      {/* Growth loop CTA */}
      <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-xl border border-primary/25 bg-accent/50 p-6 sm:flex-row">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Wonder how much your own LLM stack could save?
          </h2>
          <p className="text-xs text-muted-foreground">
            Run a free deterministic audit across 6 providers in under two
            minutes. No login required.
          </p>
        </div>
        <Button asChild>
          <Link href="/analyzer">
            Audit your own stack
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </PageContainer>
  );
}
