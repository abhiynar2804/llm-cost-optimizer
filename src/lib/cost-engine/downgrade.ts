import type {
  LeverStepTrace,
  ModelPricing,
  QualityRequirement,
  TaskType,
  TokenUsage,
} from "@/types";
import { MIN_QUALITY_SCORE_BY_REQUIREMENT } from "./constants";
import { calculateMonthlyBaseCost } from "./current-cost";
import { calculatePromptCaching } from "./prompt-caching";
import { calculateBatchPricing } from "./batch-pricing";
import { roundUsd } from "./currency";

export interface DowngradeResult {
  selectedModel: ModelPricing;
  spendBeforeUsd: number;
  spendAfterUsd: number;
  savingsUsd: number;
  changed: boolean;
  trace: LeverStepTrace;
}

/**
 * Evaluates a candidate model's complete supported post-cache, post-batch
 * monthly cost using the exact same waterfall rules as `topAlternatives`.
 */
function evaluateOptimizedCandidateCost(
  model: ModelPricing,
  usage: TokenUsage,
  repeatedPrefixPct: number,
  batchEligiblePct: number
): number {
  const base = calculateMonthlyBaseCost(model, usage);
  const caching = calculatePromptCaching(
    [
      {
        model,
        shareFraction: 1,
        baseCostUsd: base.totalUsd,
        inputCostUsd: base.inputCostUsd,
        outputCostUsd: base.outputCostUsd,
        requests: usage.requestsPerMonth,
      },
    ],
    usage,
    repeatedPrefixPct
  );
  const batch = calculateBatchPricing(caching.buckets, batchEligiblePct);
  return batch.spendAfterUsd;
}

/**
 * Step 1: Quality-aware model downgrade.
 *
 * Ranks all qualifying models (excluding legacy aliases) by their complete
 * supported post-cache, post-batch monthly cost so recommendation selection
 * stays strictly consistent with `topAlternatives`.
 *
 * Waterfall accounting stays zero-double-count: Step 1 records ONLY the
 * pre-cache/pre-batch model switch delta (`baseline - selectedBaseCost`),
 * leaving caching and batch savings strictly to Steps 3 and 4.
 */
export function calculateDowngrade(
  currentModel: ModelPricing,
  usage: TokenUsage,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
  catalog: ModelPricing[],
  repeatedPrefixPct = 0,
  batchEligiblePct = 0
): DowngradeResult {
  const baseline = calculateMonthlyBaseCost(currentModel, usage);
  const minQuality = MIN_QUALITY_SCORE_BY_REQUIREMENT[qualityRequirement];

  const eligibleModels = catalog.filter(
    (m) =>
      m.pricingStatus !== "legacy_alias" &&
      m.taskQualityTier[taskType] >= minQuality
  );

  let bestModel = currentModel;
  let bestOptimizedCost = evaluateOptimizedCandidateCost(
    currentModel,
    usage,
    repeatedPrefixPct,
    batchEligiblePct
  );
  let bestBaseCost = baseline.totalUsd;

  for (const candidate of eligibleModels) {
    const candidateOptimizedCost = evaluateOptimizedCandidateCost(
      candidate,
      usage,
      repeatedPrefixPct,
      batchEligiblePct
    );
    const candidateBaseCost = calculateMonthlyBaseCost(
      candidate,
      usage
    ).totalUsd;

    if (
      candidateOptimizedCost < bestOptimizedCost - 1e-9 ||
      (Math.abs(candidateOptimizedCost - bestOptimizedCost) <= 1e-9 &&
        candidate.taskQualityTier[taskType] >
          bestModel.taskQualityTier[taskType])
    ) {
      bestModel = candidate;
      bestOptimizedCost = candidateOptimizedCost;
      bestBaseCost = candidateBaseCost;
    }
  }

  const changed = bestModel.id !== currentModel.id;
  const savingsUsd = changed ? Math.max(0, baseline.totalUsd - bestBaseCost) : 0;
  const spendAfterUsd = baseline.totalUsd - savingsUsd;

  const limitations: string[] = [
    "Quality tiers combine public benchmarks and documented subjective judgments (see MODEL_TIERS.md). Validate with your own eval set before migrating.",
  ];
  if (bestModel.pricingStatus === "introductory_expiring") {
    limitations.push(
      `${bestModel.displayName} uses an introductory rate through 2026-12-31 ($1.50/$7.50 starting 2027-01-01).`
    );
  }
  if (bestModel.provider === "deepseek") {
    limitations.push(
      "DeepSeek costs use conservative Peak rates (Off-Peak is 50% lower outside 01–04 / 06–10 UTC Mon–Fri)."
    );
  }

  const trace: LeverStepTrace = {
    lever: "downgrade",
    label: "Model downgrade",
    order: 1,
    applied: changed && savingsUsd > 0,
    isHypothetical: false,
    spendBeforeUsd: roundUsd(baseline.totalUsd),
    eligibleSpendUsd: roundUsd(baseline.totalUsd),
    savingsUsd: roundUsd(savingsUsd),
    spendAfterUsd: roundUsd(spendAfterUsd),
    summary: changed
      ? `Switch from ${currentModel.displayName} to ${bestModel.displayName} (tier ${bestModel.taskQualityTier[taskType]}/3 meets requirement; lowest supported post-cache/post-batch cost).`
      : `Stay on ${currentModel.displayName} — already the lowest-cost qualifying model after supported discounts.`,
    assumptions: [
      `Minimum quality tier required for "${qualityRequirement}": ${minQuality}/3.`,
      "Candidates ranked by complete supported post-cache, post-batch cost (matching top alternatives).",
      "Legacy alias IDs are excluded as downgrade targets in favor of canonical active endpoints.",
    ],
    limitations,
  };

  return {
    selectedModel: bestModel,
    spendBeforeUsd: baseline.totalUsd,
    spendAfterUsd,
    savingsUsd,
    changed,
    trace,
  };
}
