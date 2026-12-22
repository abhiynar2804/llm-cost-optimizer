import type { LeverStepTrace, TokenUsage } from "@/types";
import { ASSUMED_CACHE_HIT_RATE } from "./constants";
import { getEffectiveRates } from "./current-cost";
import { clampPct, roundUsd } from "./currency";
import type { RoutedBucket } from "./routing";

export interface CachedBucketState extends RoutedBucket {
  cachedSavingsUsd: number;
  /** Input cost remaining on the repeated prefix AFTER caching (used to avoid non-stacking double-count in Batch). */
  postCachePrefixInputCostUsd: number;
  /** Non-prefix input cost untouched by caching. */
  uncachedInputCostUsd: number;
  /** Total remaining bucket cost after Step 3. */
  costAfterCachingUsd: number;
  cachingApplied: boolean;
}

export interface PromptCachingResult {
  applied: boolean;
  buckets: CachedBucketState[];
  spendBeforeUsd: number;
  eligibleSpendUsd: number;
  savingsUsd: number;
  spendAfterUsd: number;
  trace: LeverStepTrace;
}

/**
 * Step 3: Prompt caching on repeated prefix tokens.
 *
 * Accounts for BOTH cache reads (hit rate) AND cache writes / cold misses
 * (1 - hit rate). If a provider does not support/guarantee caching (`cacheReadPer1M === null`)
 * or if the write premium outweighs read savings, savings are strictly $0.
 */
export function calculatePromptCaching(
  buckets: RoutedBucket[],
  usage: TokenUsage,
  repeatedPrefixPct: number,
  cacheHitRate: number = ASSUMED_CACHE_HIT_RATE
): PromptCachingResult {
  const safePrefixPct = clampPct(repeatedPrefixPct);
  const prefixFraction = safePrefixPct / 100;
  const hitRate = Math.min(1, Math.max(0, cacheHitRate));

  const spendBeforeUsd = buckets.reduce((sum, b) => sum + b.baseCostUsd, 0);
  let eligibleSpendUsd = 0;
  let totalSavingsUsd = 0;
  const unsupportedModels: string[] = [];
  const belowMinPrefixModels: string[] = [];
  const negativeRoiModels: string[] = [];
  const prefixTokensPerRequest = Math.floor(
    Math.max(0, usage.avgInputTokens) * prefixFraction
  );

  const nextBuckets: CachedBucketState[] = buckets.map((bucket) => {
    const prefixInputCost = bucket.inputCostUsd * prefixFraction;
    const uncachedInputCost = bucket.inputCostUsd - prefixInputCost;

    if (prefixFraction <= 0 || bucket.inputCostUsd <= 0) {
      return {
        ...bucket,
        cachedSavingsUsd: 0,
        postCachePrefixInputCostUsd: prefixInputCost,
        uncachedInputCostUsd: uncachedInputCost,
        costAfterCachingUsd: bucket.baseCostUsd,
        cachingApplied: false,
      };
    }

    const rates = getEffectiveRates(bucket.model, usage.avgInputTokens);
    const minPrefixTokens = bucket.model.minCachePrefixTokens;
    if (rates.cacheReadPer1M === null || minPrefixTokens === null) {
      unsupportedModels.push(bucket.model.displayName);
      return {
        ...bucket,
        cachedSavingsUsd: 0,
        postCachePrefixInputCostUsd: prefixInputCost,
        uncachedInputCostUsd: uncachedInputCost,
        costAfterCachingUsd: bucket.baseCostUsd,
        cachingApplied: false,
      };
    }

    if (prefixTokensPerRequest < minPrefixTokens) {
      belowMinPrefixModels.push(
        `${bucket.model.displayName} (${prefixTokensPerRequest} < ${minPrefixTokens} min tokens)`
      );
      return {
        ...bucket,
        cachedSavingsUsd: 0,
        postCachePrefixInputCostUsd: prefixInputCost,
        uncachedInputCostUsd: uncachedInputCost,
        costAfterCachingUsd: bucket.baseCostUsd,
        cachingApplied: false,
      };
    }

    eligibleSpendUsd += prefixInputCost;

    // When cacheWritePer1M is null (e.g. Mistral/DeepSeek auto-cache), cold misses still pay standard inputPer1M.
    const writeOrMissRate = rates.cacheWritePer1M ?? rates.inputPer1M;
    const effectivePrefixRate =
      hitRate * rates.cacheReadPer1M + (1 - hitRate) * writeOrMissRate;

    const savingsPer1M = rates.inputPer1M - effectivePrefixRate;
    if (savingsPer1M <= 0) {
      negativeRoiModels.push(bucket.model.displayName);
      return {
        ...bucket,
        cachedSavingsUsd: 0,
        postCachePrefixInputCostUsd: prefixInputCost,
        uncachedInputCostUsd: uncachedInputCost,
        costAfterCachingUsd: bucket.baseCostUsd,
        cachingApplied: false,
      };
    }

    const prefixTokens =
      bucket.requests * usage.avgInputTokens * prefixFraction;
    const bucketSavingsUsd = (prefixTokens / 1_000_000) * savingsPer1M;
    totalSavingsUsd += bucketSavingsUsd;

    return {
      ...bucket,
      cachedSavingsUsd: bucketSavingsUsd,
      postCachePrefixInputCostUsd: Math.max(0, prefixInputCost - bucketSavingsUsd),
      uncachedInputCostUsd: uncachedInputCost,
      costAfterCachingUsd: Math.max(0, bucket.baseCostUsd - bucketSavingsUsd),
      cachingApplied: bucketSavingsUsd > 0,
    };
  });

  const spendAfterUsd = Math.max(0, spendBeforeUsd - totalSavingsUsd);
  const limitations: string[] = [
    "Assumes an 80% cache hit rate (20% cold misses / TTL writes). Short traffic bursts or low RPM may see lower real hit rates.",
    "Hourly cache storage fees (where billed separately, e.g., Google Gemini context caching) are excluded from per-request estimates.",
  ];
  if (unsupportedModels.length > 0) {
    limitations.push(
      `Caching skipped (unsupported rate or unavailable prefix threshold): ${unsupportedModels.join(", ")}.`
    );
  }
  if (belowMinPrefixModels.length > 0) {
    limitations.push(
      `Caching skipped (repeated prefix below minimum cacheable length): ${belowMinPrefixModels.join(", ")}.`
    );
  }
  if (negativeRoiModels.length > 0) {
    limitations.push(
      `Caching skipped (write fee exceeded read savings): ${negativeRoiModels.join(", ")}.`
    );
  }

  const summary =
    safePrefixPct <= 0
      ? "0% repeated prompt prefix reported; caching savings are $0."
      : totalSavingsUsd > 0
        ? `Cache ${safePrefixPct}% repeated input prefix across eligible models (${Math.round(hitRate * 100)}% assumed hit rate after write/miss costs).`
        : "No verifiable caching savings on the selected model mix.";

  return {
    applied: totalSavingsUsd > 0,
    buckets: nextBuckets,
    spendBeforeUsd,
    eligibleSpendUsd,
    savingsUsd: totalSavingsUsd,
    spendAfterUsd,
    trace: {
      lever: "caching",
      label: "Prompt caching",
      order: 3,
      applied: totalSavingsUsd > 0,
      isHypothetical: false,
      spendBeforeUsd: roundUsd(spendBeforeUsd),
      eligibleSpendUsd: roundUsd(eligibleSpendUsd),
      savingsUsd: roundUsd(totalSavingsUsd),
      spendAfterUsd: roundUsd(spendAfterUsd),
      summary,
      assumptions: [
        `Repeated prefix share applied: ${safePrefixPct}% of input tokens.`,
        `Assumed cache hit rate: ${Math.round(hitRate * 100)}% (remaining ${Math.round((1 - hitRate) * 100)}% pays provider write or standard input rate).`,
        "Applied strictly to the post-downgrade, post-routing model mix.",
      ],
      limitations,
    },
  };
}
