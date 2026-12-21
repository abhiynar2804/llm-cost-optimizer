import type { LeverStepTrace } from "@/types";
import { clampPct, roundUsd } from "./currency";
import type { CachedBucketState } from "./prompt-caching";

export interface BatchPricingResult {
  applied: boolean;
  spendBeforeUsd: number;
  eligibleSpendUsd: number;
  savingsUsd: number;
  spendAfterUsd: number;
  trace: LeverStepTrace;
}

/**
 * Step 4: 24-hour async batch pricing.
 *
 * Strictly applies each provider's published batch discount ONLY to the
 * `batchEligiblePct` share of remaining post-caching spend, respecting:
 * - Unsupported providers (`batchDiscountPct === null` → $0 savings).
 * - Stacking rules:
 *   - If `batchStacksWithCaching === true` (e.g., Anthropic), batch applies to
 *     the entire post-cache cost of the batch-eligible share.
 *   - If `batchStacksWithCaching === false` (e.g., OpenAI, Google, Mistral),
 *     batch applies conservatively ONLY to non-cached spend (uncached input + output)
 *     so already-cached prefix tokens are never double-discounted!
 */
export function calculateBatchPricing(
  buckets: CachedBucketState[],
  batchEligiblePct: number
): BatchPricingResult {
  const safeBatchPct = clampPct(batchEligiblePct);
  const batchFraction = safeBatchPct / 100;

  const spendBeforeUsd = buckets.reduce(
    (sum, b) => sum + b.costAfterCachingUsd,
    0
  );
  let eligibleSpendUsd = 0;
  let totalSavingsUsd = 0;
  const unsupportedModels: string[] = [];
  const nonStackingModels: string[] = [];

  if (batchFraction > 0) {
    for (const bucket of buckets) {
      const discountPct = bucket.model.batchDiscountPct;
      if (discountPct === null || discountPct <= 0) {
        unsupportedModels.push(bucket.model.displayName);
        continue;
      }

      let batchableCostForBucket: number;
      if (bucket.model.batchStacksWithCaching || !bucket.cachingApplied) {
        batchableCostForBucket = bucket.costAfterCachingUsd * batchFraction;
      } else {
        // Non-stacking rule: avoid double-discounting cached prefix tokens.
        nonStackingModels.push(bucket.model.displayName);
        const nonCachedCost =
          bucket.uncachedInputCostUsd + bucket.outputCostUsd;
        batchableCostForBucket = nonCachedCost * batchFraction;
      }

      eligibleSpendUsd += batchableCostForBucket;
      totalSavingsUsd += batchableCostForBucket * discountPct;
    }
  }

  const spendAfterUsd = Math.max(0, spendBeforeUsd - totalSavingsUsd);

  const limitations: string[] = [];
  if (unsupportedModels.length > 0) {
    limitations.push(
      `Batch discount unsupported or unverified (set $0): ${unsupportedModels.join(", ")}.`
    );
  }
  if (nonStackingModels.length > 0) {
    limitations.push(
      `Non-stacking conservative rule applied (batch excludes already-cached prefix tokens): ${nonStackingModels.join(", ")}.`
    );
  }
  if (limitations.length === 0) {
    limitations.push(
      "Requires async 24-hour job queues and retry handling; unsuitable for interactive real-time responses."
    );
  }

  const summary =
    safeBatchPct <= 0
      ? "0% of traffic marked 24h batch-eligible; batch savings are $0."
      : totalSavingsUsd > 0
        ? `Run ${safeBatchPct}% async traffic through provider Batch APIs on eligible remaining spend.`
        : "Selected provider/model mix does not offer verified Batch API discounts.";

  return {
    applied: totalSavingsUsd > 0,
    spendBeforeUsd,
    eligibleSpendUsd,
    savingsUsd: totalSavingsUsd,
    spendAfterUsd,
    trace: {
      lever: "batch",
      label: "Batch processing",
      order: 4,
      applied: totalSavingsUsd > 0,
      isHypothetical: false,
      spendBeforeUsd: roundUsd(spendBeforeUsd),
      eligibleSpendUsd: roundUsd(eligibleSpendUsd),
      savingsUsd: roundUsd(totalSavingsUsd),
      spendAfterUsd: roundUsd(spendAfterUsd),
      summary,
      assumptions: [
        `Batch-eligible share: ${safeBatchPct}% of requests can wait up to 24 hours.`,
        "Applied strictly to remaining spend after downgrade, routing, and prompt caching.",
      ],
      limitations,
    },
  };
}
