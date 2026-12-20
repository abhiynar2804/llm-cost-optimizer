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

export interface ModelPricing {
  /** Canonical unique ID, e.g. "openai:gpt-..." */
  id: string;
  provider: ProviderId;
  providerDisplayName: string;
  displayName: string;
  tier: ModelTier;
  /** USD per 1M input tokens */
  inputPer1M: number;
  /** USD per 1M output tokens */
  outputPer1M: number;
  /** USD per 1M cached input read tokens, or null if unsupported */
  cacheReadPer1M: number | null;
  /** USD per 1M cache write tokens, or null if no separate fee or unsupported */
  cacheWritePer1M: number | null;
  /** Fractional discount on 24h async batch traffic (e.g. 0.50 = 50% off), or null if unsupported */
  batchDiscountPct: number | null;
  /** Quality tier per task type backed by MODEL_TIERS.md citations */
  taskQualityTier: Record<TaskType, QualityScore>;
  /** Official provider pricing URL verified in PRICING_SOURCES.md */
  sourceUrl: string;
  /** Public benchmark, leaderboard, or provider doc URL cited in MODEL_TIERS.md */
  benchmarkSourceUrl: string;
  /** ISO date YYYY-MM-DD when pricing was last verified */
  lastVerified: string;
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
