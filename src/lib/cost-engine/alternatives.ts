import type {
  ModelAlternativeOption,
  ModelPricing,
  WorkloadLineInput,
} from "@/types";
import { MIN_QUALITY_SCORE_BY_REQUIREMENT } from "./constants";
import { calculateMonthlyBaseCost } from "./current-cost";
import { calculatePromptCaching } from "./prompt-caching";
import { calculateBatchPricing } from "./batch-pricing";
import { roundPct, roundUsd } from "./currency";

function buildTradeOffNote(
  candidate: ModelPricing,
  current: ModelPricing,
  recommendedId: string,
  taskType: WorkloadLineInput["taskType"]
): string {
  const score = candidate.taskQualityTier[taskType];
  if (candidate.id === recommendedId && candidate.id === current.id) {
    return "Already the lowest-cost qualifying model for your task and quality target.";
  }
  if (candidate.pricingStatus === "introductory_expiring") {
    return "Lowest cost today on an intro rate expiring 2026-12-31; re-evaluate at $1.50/$7.50 on 2027-01-01.";
  }
  if (candidate.provider === "deepseek") {
    return `Tier ${score}/3 quality at Peak rates (Off-Peak is 50% cheaper), but no async Batch API exists.`;
  }
  if (candidate.provider === "meta_hosted") {
    return `Tier ${score}/3 open-weight MoE hosted on Together AI; caching & batch excluded conservatively.`;
  }
  if (candidate.tier === "small") {
    return `Tier ${score}/3 high-throughput model; lowest cost per token, test nuanced edge cases before migrating.`;
  }
  if (candidate.tier === "mid") {
    return `Tier ${score}/3 balanced workhorse; strong price/quality step down from flagship tiers.`;
  }
  return `Tier ${score}/3 flagship model; preserves maximum headroom on complex reasoning.`;
}

/**
 * Generates the top 3 alternative qualifying models for a workload line,
 * comparing estimated post-cache, post-batch monthly cost (without routing
 * or hypothetical Meterline discounts) so comparisons stay apples-to-apples.
 */
export function buildTopAlternatives(
  workload: WorkloadLineInput,
  currentModel: ModelPricing,
  recommendedModel: ModelPricing,
  currentBaselineUsd: number,
  catalog: ModelPricing[]
): ModelAlternativeOption[] {
  const minQuality =
    MIN_QUALITY_SCORE_BY_REQUIREMENT[workload.qualityRequirement];

  const eligible = catalog.filter(
    (m) =>
      m.pricingStatus !== "legacy_alias" &&
      m.taskQualityTier[workload.taskType] >= minQuality
  );

  const scored = eligible.map((candidate) => {
    const base = calculateMonthlyBaseCost(candidate, workload);
    const caching = calculatePromptCaching(
      [
        {
          model: candidate,
          shareFraction: 1,
          baseCostUsd: base.totalUsd,
          inputCostUsd: base.inputCostUsd,
          outputCostUsd: base.outputCostUsd,
          requests: workload.requestsPerMonth,
        },
      ],
      workload,
      workload.repeatedPrefixPct
    );
    const batch = calculateBatchPricing(
      caching.buckets,
      workload.batchEligiblePct
    );

    const estimatedMonthlyUsd = batch.spendAfterUsd;
    const savingsVsCurrentUsd = currentBaselineUsd - estimatedMonthlyUsd;
    const savingsPct =
      currentBaselineUsd > 0
        ? (savingsVsCurrentUsd / currentBaselineUsd) * 100
        : 0;

    return {
      modelId: candidate.id,
      provider: candidate.provider,
      providerDisplayName: candidate.providerDisplayName,
      displayName: candidate.displayName,
      tier: candidate.tier,
      estimatedMonthlyUsd: roundUsd(estimatedMonthlyUsd),
      savingsVsCurrentUsd: roundUsd(savingsVsCurrentUsd),
      savingsPct: roundPct(savingsPct),
      qualityScore: candidate.taskQualityTier[workload.taskType],
      tradeOff: buildTradeOffNote(
        candidate,
        currentModel,
        recommendedModel.id,
        workload.taskType
      ),
      isCurrent: candidate.id === currentModel.id,
      isRecommended: candidate.id === recommendedModel.id,
      rawCost: estimatedMonthlyUsd,
    };
  });

  scored.sort((a, b) => a.rawCost - b.rawCost);

  return scored.slice(0, 3).map(({ rawCost: _rawCost, ...rest }) => {
    void _rawCost;
    return rest;
  });
}
