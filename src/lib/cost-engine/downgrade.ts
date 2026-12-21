import type {
  LeverStepTrace,
  ModelPricing,
  QualityRequirement,
  TaskType,
  TokenUsage,
} from "@/types";
import { MIN_QUALITY_SCORE_BY_REQUIREMENT } from "./constants";
import { calculateMonthlyBaseCost } from "./current-cost";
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
 * Step 1: Quality-aware model downgrade.
 *
 * Selects the cheapest model in the catalog whose `taskQualityTier[taskType]`
 * meets the user's quality requirement. If the current model is already cheaper
 * than every qualifying peer, keeps the current model with $0 savings.
 */
export function calculateDowngrade(
  currentModel: ModelPricing,
  usage: TokenUsage,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
  catalog: ModelPricing[]
): DowngradeResult {
  const baseline = calculateMonthlyBaseCost(currentModel, usage);
  const minQuality = MIN_QUALITY_SCORE_BY_REQUIREMENT[qualityRequirement];

  // Exclude legacy alias duplicates when choosing a target recommendation
  const eligibleModels = catalog.filter(
    (m) =>
      m.pricingStatus !== "legacy_alias" &&
      m.taskQualityTier[taskType] >= minQuality
  );

  let bestModel = currentModel;
  let bestCost = baseline.totalUsd;

  for (const candidate of eligibleModels) {
    const candidateCost = calculateMonthlyBaseCost(candidate, usage).totalUsd;
    // Prefer strictly lower cost; break exact ties by higher quality score
    if (
      candidateCost < bestCost - 1e-9 ||
      (Math.abs(candidateCost - bestCost) <= 1e-9 &&
        candidate.taskQualityTier[taskType] > bestModel.taskQualityTier[taskType])
    ) {
      bestModel = candidate;
      bestCost = candidateCost;
    }
  }

  const changed = bestModel.id !== currentModel.id;
  const savingsUsd = changed ? Math.max(0, baseline.totalUsd - bestCost) : 0;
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
      ? `Switch from ${currentModel.displayName} to ${bestModel.displayName} (tier ${bestModel.taskQualityTier[taskType]}/3 meets requirement).`
      : `Stay on ${currentModel.displayName} — already the lowest-cost model meeting your quality requirement.`,
    assumptions: [
      `Minimum quality tier required for "${qualityRequirement}": ${minQuality}/3.`,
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
