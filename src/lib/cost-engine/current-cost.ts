import type { ModelPricing, TokenUsage } from "@/types";

export interface EffectiveTokenRates {
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number | null;
  cacheWritePer1M: number | null;
  usedLongContextTier: boolean;
}

/**
 * Resolves the active per-1M-token rates for a given request size,
 * automatically applying long-context pricing tiers (e.g., OpenAI >272k,
 * Anthropic Haiku >100k, Google Gemini 3.1 Pro >200k).
 */
export function getEffectiveRates(
  model: ModelPricing,
  avgInputTokens: number
): EffectiveTokenRates {
  const longTier = model.longContextTier;
  if (longTier && avgInputTokens > longTier.thresholdInputTokens) {
    return {
      inputPer1M: longTier.inputPer1M,
      outputPer1M: longTier.outputPer1M,
      cacheReadPer1M: longTier.cacheReadPer1M,
      cacheWritePer1M: longTier.cacheWritePer1M,
      usedLongContextTier: true,
    };
  }

  return {
    inputPer1M: model.inputPer1M,
    outputPer1M: model.outputPer1M,
    cacheReadPer1M: model.cacheReadPer1M,
    cacheWritePer1M: model.cacheWritePer1M,
    usedLongContextTier: false,
  };
}

export interface MonthlyBaseCostResult {
  inputCostUsd: number;
  outputCostUsd: number;
  totalUsd: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  effectiveRates: EffectiveTokenRates;
}

/**
 * Computes baseline monthly cost strictly from published per-million-token rates:
 *   inputCost  = (requests * avgInputTokens / 1,000,000) * inputPer1M
 *   outputCost = (requests * avgOutputTokens / 1,000,000) * outputPer1M
 */
export function calculateMonthlyBaseCost(
  model: ModelPricing,
  usage: TokenUsage
): MonthlyBaseCostResult {
  const requests = Math.max(0, usage.requestsPerMonth);
  const avgIn = Math.max(0, usage.avgInputTokens);
  const avgOut = Math.max(0, usage.avgOutputTokens);

  const effectiveRates = getEffectiveRates(model, avgIn);
  const totalInputTokens = requests * avgIn;
  const totalOutputTokens = requests * avgOut;

  const inputCostUsd = (totalInputTokens / 1_000_000) * effectiveRates.inputPer1M;
  const outputCostUsd =
    (totalOutputTokens / 1_000_000) * effectiveRates.outputPer1M;

  return {
    inputCostUsd,
    outputCostUsd,
    totalUsd: inputCostUsd + outputCostUsd,
    totalInputTokens,
    totalOutputTokens,
    effectiveRates,
  };
}
