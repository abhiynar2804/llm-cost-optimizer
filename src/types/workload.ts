import type { ProviderId, QualityRequirement, TaskType } from "./pricing";

export type MonthlySpendBand =
  | "under_500"
  | "500_1k"
  | "1k_5k"
  | "5k_25k"
  | "over_25k";

export type LeadIntent = "save_report" | "meterline_call" | "price_alert";

export const MONTHLY_SPEND_BAND_LABELS: Record<MonthlySpendBand, string> = {
  under_500: "Under $500 / mo",
  "500_1k": "$500 – $1,000 / mo",
  "1k_5k": "$1,000 – $5,000 / mo",
  "5k_25k": "$5,000 – $25,000 / mo",
  over_25k: "Over $25,000 / mo",
};

export interface TokenUsage {
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
}

export interface WorkloadLineInput extends TokenUsage {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Percentage (0–100) of input tokens that represent a repeated cacheable prefix. */
  repeatedPrefixPct: number;
  /** Percentage (0–100) of requests that can wait up to 24 hours for batch pricing. */
  batchEligiblePct: number;
  /** Marks whether this line originated from AI intake and requires user review. */
  wasAiInferred?: boolean;
  /** Specific field names inferred by AI intake (for UI badges). */
  inferredFields?: string[];
  /** Optional short explanation of what was inferred from plain English. */
  confidenceNote?: string;
}

export type LeverId =
  | "downgrade"
  | "routing"
  | "caching"
  | "batch"
  | "committed_capacity";

/** Full audit trace for a single optimization lever in the sequential waterfall. */
export interface LeverStepTrace {
  lever: LeverId;
  label: string;
  order: 1 | 2 | 3 | 4 | 5;
  applied: boolean;
  isHypothetical: boolean;
  spendBeforeUsd: number;
  eligibleSpendUsd: number;
  savingsUsd: number;
  spendAfterUsd: number;
  summary: string;
  assumptions: string[];
  limitations: string[];
}

export interface LeverSavingsBreakdown {
  downgradeUsd: number;
  routingUsd: number;
  cachingUsd: number;
  batchUsd: number;
  /** Total list-price savings = downgrade + routing + caching + batch */
  totalListSavingsUsd: number;
  /** Hypothetical flat 20% Meterline committed capacity discount applied AFTER list optimizations */
  committedCapacityUsd: number;
}

export interface ModelAlternativeOption {
  modelId: string;
  provider: ProviderId;
  providerDisplayName: string;
  displayName: string;
  tier: "flagship" | "mid" | "small";
  estimatedMonthlyUsd: number;
  savingsVsCurrentUsd: number;
  savingsPct: number;
  qualityScore: 1 | 2 | 3;
  tradeOff: string;
  isCurrent: boolean;
  isRecommended: boolean;
}

export interface WorkloadLineResult {
  workloadId: string;
  workloadName: string;
  currentProvider: ProviderId;
  currentModelId: string;
  currentModelName: string;
  recommendedProvider: ProviderId;
  recommendedModelId: string;
  recommendedModelName: string;
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPct: number;
  finalWithMeterlineMonthlyUsd: number;
  levers: LeverSavingsBreakdown;
  leverTraces: LeverStepTrace[];
  routingSplitPct: number;
  routingTargetModelId: string | null;
  routingTargetModelName: string | null;
  reason: string;
  topAlternatives: ModelAlternativeOption[];
}

export interface PricingSourceMeta {
  pricingVersion: string;
  currency: "USD";
  sources: Array<{
    provider: ProviderId;
    displayName: string;
    officialPricingUrl: string;
    lastVerified: string;
    note?: string;
  }>;
  meterlineOfferDisclosure: string;
}

export interface CostAnalysisResult {
  pricingVersion: string;
  currency: "USD";
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  committedCapacitySavingsUsd: number;
  finalWithMeterlineMonthlyUsd: number;
  savingsPct: number;
  isEfficient: boolean;
  qualifiesForMeterlineCall: boolean;
  leverTotals: LeverSavingsBreakdown;
  lines: WorkloadLineResult[];
  assumptions: string[];
  leverOrder: string[];
  pricingMeta: PricingSourceMeta;
}
