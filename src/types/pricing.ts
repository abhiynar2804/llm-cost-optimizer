export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "meta_hosted";

export type ModelTier = "flagship" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multistep";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

/** 3 = frontier capability, 2 = strong mid-tier capability, 1 = basic/efficient capability. */
export type QualityScore = 1 | 2 | 3;

export type PricingStatus = "verified" | "introductory_expiring" | "legacy_alias";

export interface LongContextTier {
  /** Input token threshold per request above which long-context pricing applies. */
  thresholdInputTokens: number;
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number | null;
  cacheWritePer1M: number | null;
}

export interface ModelPricing {
  /** Canonical unique ID, e.g. "openai:gpt-6.3-astra" */
  id: string;
  provider: ProviderId;
  providerDisplayName: string;
  displayName: string;
  tier: ModelTier;
  /** Current verification / lifecycle status */
  pricingStatus: PricingStatus;
  /** USD per 1M input tokens (standard / short-context rate) */
  inputPer1M: number;
  /** USD per 1M output tokens (standard / short-context rate) */
  outputPer1M: number;
  /** USD per 1M cached input read tokens, or null if unsupported/unverified */
  cacheReadPer1M: number | null;
  /** USD per 1M cache write tokens, or null if no separate write fee or unsupported */
  cacheWritePer1M: number | null;
  /** Minimum repeated prefix tokens per request required to activate caching, or null if unavailable/unsupported */
  minCachePrefixTokens: number | null;
  /** Optional long-context pricing tier (e.g. >100k, >200k, >272k input tokens) */
  longContextTier: LongContextTier | null;
  /** Fractional discount on 24h async batch traffic (e.g. 0.50 = 50% off), or null if unsupported/unverified */
  batchDiscountPct: number | null;
  /** Whether prompt caching can stack cleanly with batch discounts on this provider */
  batchStacksWithCaching: boolean;
  /** Quality tier per task type backed by MODEL_TIERS.md citations */
  taskQualityTier: Record<TaskType, QualityScore>;
  /** Official provider pricing URL verified in PRICING_SOURCES.md */
  sourceUrl: string;
  /** Public benchmark, leaderboard, or provider doc URL cited in MODEL_TIERS.md */
  benchmarkSourceUrl: string;
  /** ISO date YYYY-MM-DD when pricing was last verified */
  lastVerified: string;
  /** Provider-specific billing notes (TTL, Peak/Off-Peak, expiring intro rate, etc.) */
  pricingNotes: string;
  /** Cache retention / support notes */
  cacheNotes: string;
  /** Batch eligibility / restriction notes */
  batchNotes: string;
}

export interface ProviderMetadata {
  id: ProviderId;
  displayName: string;
  shortDescription: string;
  officialPricingUrl: string;
}

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  meta_hosted: "Open-Weight (Hosted)",
};

export const MODEL_TIER_LABELS: Record<ModelTier, string> = {
  flagship: "Flagship",
  mid: "Mid-tier",
  small: "Smallest",
};

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat assistant",
  classification_extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic_multistep: "Agentic / multi-step",
};

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};
