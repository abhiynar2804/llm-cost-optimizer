import { THRESHOLDS } from "@/config/app";
import {
  MODEL_PRICING_CATALOG,
  PRICING_VERSION,
  getModelPricing,
  getPricingSourceMeta,
} from "@/lib/pricing/catalog";
import type {
  CostAnalysisResult,
  LeverSavingsBreakdown,
  ModelPricing,
  ProviderId,
  WorkloadLineInput,
  WorkloadLineResult,
} from "@/types";
import { WATERFALL_LEVER_ORDER } from "./constants";
import { roundPct, roundUsd } from "./currency";
import { calculateDowngrade } from "./downgrade";
import { calculateSmartRouting } from "./routing";
import { calculatePromptCaching } from "./prompt-caching";
import { calculateBatchPricing } from "./batch-pricing";
import { calculateCommittedCapacity } from "./committed-capacity";
import { buildTopAlternatives } from "./alternatives";

export class UnsupportedModelError extends Error {
  public readonly modelId: string;

  constructor(modelId: string) {
    super(`Unsupported or unavailable model ID: "${modelId}".`);
    this.name = "UnsupportedModelError";
    this.modelId = modelId;
  }
}

function buildLineReason(
  current: ModelPricing,
  recommended: ModelPricing,
  levers: LeverSavingsBreakdown,
  routingSplitPct: number
): string {
  const parts: string[] = [];
  if (recommended.id !== current.id && levers.downgradeUsd > 0) {
    parts.push(`switching to ${recommended.displayName} cuts base spend`);
  }
  if (routingSplitPct > 0 && levers.routingUsd > 0) {
    parts.push(`routing ${routingSplitPct}% of easy calls to a small model`);
  }
  if (levers.cachingUsd > 0) {
    parts.push(`caching repeated prompt prefixes`);
  }
  if (levers.batchUsd > 0) {
    parts.push(`moving eligible jobs to 24h Batch APIs`);
  }

  if (parts.length === 0) {
    return `${current.displayName} is already cost-efficient for your stated quality, prefix, and batch settings.`;
  }

  return `Savings come from ${parts.join(", ")}.`;
}

/**
 * Pure deterministic cost analysis for a single workload line.
 *
 * Strict sequential waterfall (zero double-counting):
 *   1. Model downgrade   → operates on baseline spend
 *   2. Smart routing     → operates on selected model from Step 1
 *   3. Prompt caching    → operates on post-routing model buckets from Step 2
 *   4. Batch processing  → operates on remaining post-caching eligible spend from Step 3
 *   5. Meterline 20%     → hypothetical flat discount on remaining list spend from Step 4
 */
export function analyzeWorkloadLine(
  workload: WorkloadLineInput,
  catalog: ModelPricing[] = MODEL_PRICING_CATALOG
): WorkloadLineResult {
  const lookup =
    catalog === MODEL_PRICING_CATALOG
      ? getModelPricing(workload.modelId)
      : catalog.find((m) => m.id === workload.modelId);

  if (!lookup) {
    throw new UnsupportedModelError(workload.modelId);
  }

  const downgrade = calculateDowngrade(
    lookup,
    workload,
    workload.taskType,
    workload.qualityRequirement,
    catalog,
    workload.repeatedPrefixPct,
    workload.batchEligiblePct
  );

  const routing = calculateSmartRouting(
    downgrade.selectedModel,
    workload,
    workload.taskType,
    workload.qualityRequirement,
    catalog
  );

  const caching = calculatePromptCaching(
    routing.buckets,
    workload,
    workload.repeatedPrefixPct
  );

  const batch = calculateBatchPricing(
    caching.buckets,
    workload.batchEligiblePct
  );

  const committed = calculateCommittedCapacity(batch.spendAfterUsd);

  const currentMonthlyRaw = downgrade.spendBeforeUsd;
  const optimizedMonthlyRaw = batch.spendAfterUsd;
  const totalListSavingsRaw =
    downgrade.savingsUsd +
    routing.savingsUsd +
    caching.savingsUsd +
    batch.savingsUsd;

  const currentMonthlyUsd = roundUsd(currentMonthlyRaw);
  const optimizedMonthlyUsd = roundUsd(optimizedMonthlyRaw);
  let downgradeUsd = roundUsd(downgrade.savingsUsd);
  let routingUsd = roundUsd(routing.savingsUsd);
  let cachingUsd = roundUsd(caching.savingsUsd);
  let batchUsd = roundUsd(batch.savingsUsd);

  // Absorb any sub-cent rounding residue (<= $0.02) into the largest active lever
  // so displayed numbers always reconcile exactly:
  //   currentMonthlyUsd - (downgrade + routing + caching + batch) === optimizedMonthlyUsd
  const targetSavingsUsd = roundUsd(
    Math.max(0, currentMonthlyUsd - optimizedMonthlyUsd)
  );
  const leverSumUsd = roundUsd(
    downgradeUsd + routingUsd + cachingUsd + batchUsd
  );
  const residue = roundUsd(targetSavingsUsd - leverSumUsd);
  if (Math.abs(residue) > 0 && Math.abs(residue) <= 0.03) {
    if (downgradeUsd >= routingUsd && downgradeUsd >= cachingUsd && downgradeUsd >= batchUsd) {
      downgradeUsd = roundUsd(Math.max(0, downgradeUsd + residue));
    } else if (routingUsd >= cachingUsd && routingUsd >= batchUsd) {
      routingUsd = roundUsd(Math.max(0, routingUsd + residue));
    } else if (cachingUsd >= batchUsd) {
      cachingUsd = roundUsd(Math.max(0, cachingUsd + residue));
    } else {
      batchUsd = roundUsd(Math.max(0, batchUsd + residue));
    }
  }

  const reconciledListSavingsUsd = roundUsd(
    downgradeUsd + routingUsd + cachingUsd + batchUsd
  );
  const annualSavingsUsd = roundUsd(reconciledListSavingsUsd * 12);

  const levers: LeverSavingsBreakdown = {
    downgradeUsd,
    routingUsd,
    cachingUsd,
    batchUsd,
    totalListSavingsUsd: reconciledListSavingsUsd,
    committedCapacityUsd: roundUsd(committed.savingsUsd),
  };

  const savingsPct =
    currentMonthlyRaw > 0
      ? (totalListSavingsRaw / currentMonthlyRaw) * 100
      : 0;

  const topAlternatives = buildTopAlternatives(
    workload,
    lookup,
    downgrade.selectedModel,
    currentMonthlyRaw,
    catalog
  );

  return {
    workloadId: workload.id,
    workloadName: workload.name || `${lookup.displayName} workload`,
    currentProvider: lookup.provider,
    currentModelId: lookup.id,
    currentModelName: lookup.displayName,
    recommendedProvider: downgrade.selectedModel.provider,
    recommendedModelId: downgrade.selectedModel.id,
    recommendedModelName: downgrade.selectedModel.displayName,
    currentMonthlyUsd,
    optimizedMonthlyUsd,
    monthlySavingsUsd: reconciledListSavingsUsd,
    annualSavingsUsd,
    savingsPct: roundPct(savingsPct),
    finalWithMeterlineMonthlyUsd: roundUsd(committed.spendAfterUsd),
    levers,
    leverTraces: [
      downgrade.trace,
      routing.trace,
      caching.trace,
      batch.trace,
      committed.trace,
    ],
    routingSplitPct: routing.routingSplitPct,
    routingTargetModelId: routing.targetModel?.id ?? null,
    routingTargetModelName: routing.targetModel?.displayName ?? null,
    reason: buildLineReason(
      lookup,
      downgrade.selectedModel,
      levers,
      routing.routingSplitPct
    ),
    topAlternatives,
  };
}

/**
 * Analyzes an entire multi-line LLM stack deterministically.
 * Zero AI calls, zero external mutations, strictly reproducible.
 */
export function analyzeWorkloads(
  workloads: WorkloadLineInput[],
  catalog: ModelPricing[] = MODEL_PRICING_CATALOG
): CostAnalysisResult {
  const lines = workloads.map((line) => analyzeWorkloadLine(line, catalog));

  const currentMonthlyRaw = lines.reduce(
    (sum, line) => sum + line.currentMonthlyUsd,
    0
  );
  const optimizedMonthlyRaw = lines.reduce(
    (sum, line) => sum + line.optimizedMonthlyUsd,
    0
  );
  const downgradeUsd = lines.reduce(
    (sum, line) => sum + line.levers.downgradeUsd,
    0
  );
  const routingUsd = lines.reduce(
    (sum, line) => sum + line.levers.routingUsd,
    0
  );
  const cachingUsd = lines.reduce(
    (sum, line) => sum + line.levers.cachingUsd,
    0
  );
  const batchUsd = lines.reduce((sum, line) => sum + line.levers.batchUsd, 0);
  const committedCapacityUsd = lines.reduce(
    (sum, line) => sum + line.levers.committedCapacityUsd,
    0
  );
  const totalListSavingsUsd =
    downgradeUsd + routingUsd + cachingUsd + batchUsd;
  const finalWithMeterlineMonthlyUsd = lines.reduce(
    (sum, line) => sum + line.finalWithMeterlineMonthlyUsd,
    0
  );

  const savingsPct =
    currentMonthlyRaw > 0
      ? (totalListSavingsUsd / currentMonthlyRaw) * 100
      : 0;

  const providersUsed: ProviderId[] = [];
  for (const line of lines) {
    providersUsed.push(line.currentProvider, line.recommendedProvider);
    for (const alt of line.topAlternatives) {
      providersUsed.push(alt.provider);
    }
  }

  return {
    pricingVersion: PRICING_VERSION,
    currency: "USD",
    currentMonthlyUsd: roundUsd(currentMonthlyRaw),
    optimizedMonthlyUsd: roundUsd(optimizedMonthlyRaw),
    monthlySavingsUsd: roundUsd(totalListSavingsUsd),
    annualSavingsUsd: roundUsd(totalListSavingsUsd * 12),
    committedCapacitySavingsUsd: roundUsd(committedCapacityUsd),
    finalWithMeterlineMonthlyUsd: roundUsd(finalWithMeterlineMonthlyUsd),
    savingsPct: roundPct(savingsPct),
    isEfficient: totalListSavingsUsd < THRESHOLDS.lowSavingsMonthlyUsd,
    qualifiesForMeterlineCall:
      totalListSavingsUsd >= THRESHOLDS.highSavingsMonthlyUsd,
    leverTotals: {
      downgradeUsd: roundUsd(downgradeUsd),
      routingUsd: roundUsd(routingUsd),
      cachingUsd: roundUsd(cachingUsd),
      batchUsd: roundUsd(batchUsd),
      totalListSavingsUsd: roundUsd(totalListSavingsUsd),
      committedCapacityUsd: roundUsd(committedCapacityUsd),
    },
    lines,
    assumptions: [
      `All provider list prices verified on ${PRICING_VERSION} (see PRICING_SOURCES.md).`,
      "Prompt caching assumes an 80% cache hit rate (20% cold misses / TTL writes) and excludes separate hourly storage fees.",
      "DeepSeek uses conservative Peak rates as baseline and reports $0 Batch API savings (no async Batch API tier exists).",
      "Together AI Llama serverless models report $0 caching and $0 batch discounts conservatively where per-SKU rates are unverified.",
      "Smart routing splits are conservative task-type heuristics (0% when 'must_stay_frontier').",
      "Meterline committed capacity (flat 20% off remaining list-price spend) is a hypothetical commercial assumption, not a provider list price.",
    ],
    leverOrder: WATERFALL_LEVER_ORDER,
    pricingMeta: getPricingSourceMeta(providersUsed),
  };
}
