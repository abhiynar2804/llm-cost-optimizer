import { prisma } from "./prisma";
import type { CostAnalysisResult, ProviderId, PublicReportDto, QualityRequirement, TaskType } from "@/types";

/**
 * Public-safe report lookup using an explicit Prisma `select` allowlist.
 *
 * Security invariant: `leads` (email, companyName, role, monthlySpendBand)
 * are NEVER queried or serialized here, guaranteeing zero PII leakage on
 * public report pages, API endpoints, and Open Graph images.
 */
export async function getPublicReportBySlug(slug: string): Promise<PublicReportDto | null> {
  const record = await prisma.report.findUnique({
    where: { slug },
    select: {
      slug: true,
      pricingVersion: true,
      createdAt: true,
      currentMonthlyUsd: true,
      optimizedMonthlyUsd: true,
      monthlySavingsUsd: true,
      annualSavingsUsd: true,
      committedCapacitySavingsUsd: true,
      isEfficient: true,
      resultsSnapshotJson: true,
      workloads: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          provider: true,
          modelId: true,
          requestsPerMonth: true,
          avgInputTokens: true,
          avgOutputTokens: true,
          taskType: true,
          qualityRequirement: true,
          repeatedPrefixPct: true,
          batchEligiblePct: true,
          wasAiInferred: true,
        },
      },
    },
  });

  if (!record) {
    return null;
  }

  return {
    slug: record.slug,
    pricingVersion: record.pricingVersion,
    createdAt: record.createdAt.toISOString(),
    currentMonthlyUsd: record.currentMonthlyUsd,
    optimizedMonthlyUsd: record.optimizedMonthlyUsd,
    monthlySavingsUsd: record.monthlySavingsUsd,
    annualSavingsUsd: record.annualSavingsUsd,
    committedCapacitySavingsUsd: record.committedCapacitySavingsUsd,
    isEfficient: record.isEfficient,
    workloads: record.workloads.map((w) => ({
      id: w.id,
      name: w.name,
      provider: w.provider as ProviderId,
      modelId: w.modelId,
      requestsPerMonth: w.requestsPerMonth,
      avgInputTokens: w.avgInputTokens,
      avgOutputTokens: w.avgOutputTokens,
      taskType: w.taskType as TaskType,
      qualityRequirement: w.qualityRequirement as QualityRequirement,
      repeatedPrefixPct: w.repeatedPrefixPct,
      batchEligiblePct: w.batchEligiblePct,
      wasAiInferred: w.wasAiInferred,
    })),
    results: record.resultsSnapshotJson as unknown as CostAnalysisResult,
  };
}
