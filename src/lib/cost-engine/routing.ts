import type {
  LeverStepTrace,
  ModelPricing,
  QualityRequirement,
  TaskType,
  TokenUsage,
} from "@/types";
import { DEFAULT_ROUTING_SPLIT_BY_TASK } from "./constants";
import { calculateMonthlyBaseCost } from "./current-cost";
import { roundUsd } from "./currency";

export interface RoutedBucket {
  model: ModelPricing;
  shareFraction: number;
  baseCostUsd: number;
  inputCostUsd: number;
  outputCostUsd: number;
  requests: number;
}

export interface SmartRoutingResult {
  applied: boolean;
  routingSplitPct: number;
  targetModel: ModelPricing | null;
  buckets: RoutedBucket[];
  spendBeforeUsd: number;
  spendAfterUsd: number;
  savingsUsd: number;
  trace: LeverStepTrace;
}

/**
 * Step 2: Weighted smart routing.
 *
 * Splits only the assumed easy-request percentage of the SELECTED model's
 * traffic (never the replaced pre-downgrade model!) to the cheapest small-tier
 * model. Returns explicit weighted traffic buckets so caching and batch operate
 * strictly on the post-routing model mix.
 */
export function calculateSmartRouting(
  primaryModel: ModelPricing,
  usage: TokenUsage,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
  catalog: ModelPricing[]
): SmartRoutingResult {
  const primaryCost = calculateMonthlyBaseCost(primaryModel, usage);

  const primaryOnlyBucket: RoutedBucket = {
    model: primaryModel,
    shareFraction: 1,
    baseCostUsd: primaryCost.totalUsd,
    inputCostUsd: primaryCost.inputCostUsd,
    outputCostUsd: primaryCost.outputCostUsd,
    requests: usage.requestsPerMonth,
  };

  const splitMeta = DEFAULT_ROUTING_SPLIT_BY_TASK[taskType];

  // Respect "must_stay_frontier" honestly: never route frontier-required work to small models
  if (qualityRequirement === "must_stay_frontier" || splitMeta.splitPct <= 0) {
    return {
      applied: false,
      routingSplitPct: 0,
      targetModel: null,
      buckets: [primaryOnlyBucket],
      spendBeforeUsd: primaryCost.totalUsd,
      spendAfterUsd: primaryCost.totalUsd,
      savingsUsd: 0,
      trace: {
        lever: "routing",
        label: "Smart routing",
        order: 2,
        applied: false,
        isHypothetical: false,
        spendBeforeUsd: roundUsd(primaryCost.totalUsd),
        eligibleSpendUsd: 0,
        savingsUsd: 0,
        spendAfterUsd: roundUsd(primaryCost.totalUsd),
        summary: "Skipped because workload requires frontier quality throughout.",
        assumptions: ["0% routed to smaller models when quality requirement is 'must_stay_frontier'."],
        limitations: ["No routing savings claimed without user approval to relax quality requirements."],
      },
    };
  }

  // Already on a small-tier model — nothing smaller to route to
  if (primaryModel.tier === "small") {
    return {
      applied: false,
      routingSplitPct: 0,
      targetModel: null,
      buckets: [primaryOnlyBucket],
      spendBeforeUsd: primaryCost.totalUsd,
      spendAfterUsd: primaryCost.totalUsd,
      savingsUsd: 0,
      trace: {
        lever: "routing",
        label: "Smart routing",
        order: 2,
        applied: false,
        isHypothetical: false,
        spendBeforeUsd: roundUsd(primaryCost.totalUsd),
        eligibleSpendUsd: 0,
        savingsUsd: 0,
        spendAfterUsd: roundUsd(primaryCost.totalUsd),
        summary: `${primaryModel.displayName} is already a small-tier model; no further routing savings.`,
        assumptions: ["Smart routing targets small-tier models only."],
        limitations: ["Does not simulate splitting to ultra-specialized fine-tuned classifiers."],
      },
    };
  }

  // Pick cheapest active small-tier model strictly cheaper than primaryModel
  const smallCandidates = catalog.filter(
    (m) =>
      m.tier === "small" &&
      m.pricingStatus !== "legacy_alias" &&
      m.id !== primaryModel.id
  );

  let bestTarget: ModelPricing | null = null;
  let bestTargetFullCost = primaryCost.totalUsd;

  for (const candidate of smallCandidates) {
    const candidateCost = calculateMonthlyBaseCost(candidate, usage).totalUsd;
    if (candidateCost < bestTargetFullCost - 1e-9) {
      bestTarget = candidate;
      bestTargetFullCost = candidateCost;
    }
  }

  if (!bestTarget) {
    return {
      applied: false,
      routingSplitPct: 0,
      targetModel: null,
      buckets: [primaryOnlyBucket],
      spendBeforeUsd: primaryCost.totalUsd,
      spendAfterUsd: primaryCost.totalUsd,
      savingsUsd: 0,
      trace: {
        lever: "routing",
        label: "Smart routing",
        order: 2,
        applied: false,
        isHypothetical: false,
        spendBeforeUsd: roundUsd(primaryCost.totalUsd),
        eligibleSpendUsd: 0,
        savingsUsd: 0,
        spendAfterUsd: roundUsd(primaryCost.totalUsd),
        summary: `No small-tier model is cheaper than ${primaryModel.displayName} for this token shape.`,
        assumptions: [`Evaluated ${smallCandidates.length} small-tier models at this request's input/output ratio.`],
        limitations: ["Zero routing savings applied."],
      },
    };
  }

  const routeFraction = splitMeta.splitPct / 100;
  const keepFraction = 1 - routeFraction;
  const targetFull = calculateMonthlyBaseCost(bestTarget, usage);

  const primaryBucket: RoutedBucket = {
    model: primaryModel,
    shareFraction: keepFraction,
    baseCostUsd: primaryCost.totalUsd * keepFraction,
    inputCostUsd: primaryCost.inputCostUsd * keepFraction,
    outputCostUsd: primaryCost.outputCostUsd * keepFraction,
    requests: usage.requestsPerMonth * keepFraction,
  };

  const routedBucket: RoutedBucket = {
    model: bestTarget,
    shareFraction: routeFraction,
    baseCostUsd: targetFull.totalUsd * routeFraction,
    inputCostUsd: targetFull.inputCostUsd * routeFraction,
    outputCostUsd: targetFull.outputCostUsd * routeFraction,
    requests: usage.requestsPerMonth * routeFraction,
  };

  const spendAfterUsd = primaryBucket.baseCostUsd + routedBucket.baseCostUsd;
  const savingsUsd = Math.max(0, primaryCost.totalUsd - spendAfterUsd);
  const eligibleSpendUsd = primaryCost.totalUsd * routeFraction;

  return {
    applied: savingsUsd > 0,
    routingSplitPct: splitMeta.splitPct,
    targetModel: bestTarget,
    buckets: [primaryBucket, routedBucket],
    spendBeforeUsd: primaryCost.totalUsd,
    spendAfterUsd,
    savingsUsd,
    trace: {
      lever: "routing",
      label: "Smart routing",
      order: 2,
      applied: savingsUsd > 0,
      isHypothetical: false,
      spendBeforeUsd: roundUsd(primaryCost.totalUsd),
      eligibleSpendUsd: roundUsd(eligibleSpendUsd),
      savingsUsd: roundUsd(savingsUsd),
      spendAfterUsd: roundUsd(spendAfterUsd),
      summary: `Route ${splitMeta.splitPct}% of easy traffic to ${bestTarget.displayName}; keep ${100 - splitMeta.splitPct}% on ${primaryModel.displayName}.`,
      assumptions: [
        splitMeta.rationale,
        "Does not add routing classifier overhead (typically <$0.05/1M tokens or deterministic rules).",
      ],
      limitations: [
        "Split percentage is a task-type heuristic, not measured from your live prompt distribution.",
      ],
    },
  };
}
