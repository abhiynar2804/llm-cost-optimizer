import type { ModelTier, ProviderId, ProviderMetadata } from "@/types";

export interface ModelCatalogEntry {
  /** Canonical ID used across forms, AI intake, and database records. */
  id: string;
  provider: ProviderId;
  providerDisplayName: string;
  /** Exact provider API model name / alias. */
  apiModelName: string;
  displayName: string;
  tier: ModelTier;
  shortNote: string;
  officialPricingUrl: string;
}

export const PROVIDER_CATALOG: ProviderMetadata[] = [
  {
    id: "openai",
    displayName: "OpenAI",
    shortDescription: "GPT-6 Astra flagship, Sol workhorse, and Luna efficient tier",
    officialPricingUrl: "https://openai.com/api/pricing",
  },
  {
    id: "anthropic",
    displayName: "Anthropic",
    shortDescription: "Claude 5.5 Opus, Sonnet, and Haiku family",
    officialPricingUrl: "https://www.anthropic.com/pricing",
  },
  {
    id: "google",
    displayName: "Google (Gemini)",
    shortDescription: "Gemini 3 Pro, 3.8 Flash, and 3.5 Flash-Lite",
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "mistral",
    displayName: "Mistral",
    shortDescription: "Mistral Large, Mistral Small, and Ministral 8B",
    officialPricingUrl: "https://mistral.ai/pricing",
  },
  {
    id: "deepseek",
    displayName: "DeepSeek",
    shortDescription: "DeepSeek V4 Pro, Flash, and legacy non-thinking alias",
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  {
    id: "meta_hosted",
    displayName: "Meta Llama (Hosted — Together AI)",
    shortDescription: "Open-weight Llama 4 Maverick, Scout, and Llama 3.1 8B Turbo",
    officialPricingUrl: "https://www.together.ai/pricing",
  },
];

/**
 * Verified model catalog across all 6 required provider categories.
 * Each provider includes flagship, mid-tier, and smallest options (18 total).
 * Exact per-token rates, cache rates, and batch discounts are added and cited
 * in Phase 4 (`src/lib/pricing/catalog.ts` and `PRICING_SOURCES.md`).
 */
export const MODEL_CATALOG: ModelCatalogEntry[] = [
  // OpenAI
  {
    id: "openai:gpt-6.3-astra",
    provider: "openai",
    providerDisplayName: "OpenAI",
    apiModelName: "gpt-6.3-astra",
    displayName: "GPT-6.3 Astra",
    tier: "flagship",
    shortNote: "Complex reasoning & advanced agentic coding",
    officialPricingUrl: "https://openai.com/api/pricing",
  },
  {
    id: "openai:gpt-6.2-sol",
    provider: "openai",
    providerDisplayName: "OpenAI",
    apiModelName: "gpt-6.2-sol",
    displayName: "GPT-6.2 Sol",
    tier: "mid",
    shortNote: "Balanced workhorse for everyday production apps",
    officialPricingUrl: "https://openai.com/api/pricing",
  },
  {
    id: "openai:gpt-6-luna",
    provider: "openai",
    providerDisplayName: "OpenAI",
    apiModelName: "gpt-6-luna",
    displayName: "GPT-6 Luna",
    tier: "small",
    shortNote: "Cost-efficient high-volume execution",
    officialPricingUrl: "https://openai.com/api/pricing",
  },

  // Anthropic
  {
    id: "anthropic:claude-opus-5-5",
    provider: "anthropic",
    providerDisplayName: "Anthropic",
    apiModelName: "claude-opus-5-5",
    displayName: "Claude Opus 5.5",
    tier: "flagship",
    shortNote: "Heavy agents, deep reasoning & complex coding",
    officialPricingUrl: "https://www.anthropic.com/pricing",
  },
  {
    id: "anthropic:claude-sonnet-5-5",
    provider: "anthropic",
    providerDisplayName: "Anthropic",
    apiModelName: "claude-sonnet-5-5",
    displayName: "Claude Sonnet 5.5",
    tier: "mid",
    shortNote: "Balanced speed and intelligence across tasks",
    officialPricingUrl: "https://www.anthropic.com/pricing",
  },
  {
    id: "anthropic:claude-haiku-5-5",
    provider: "anthropic",
    providerDisplayName: "Anthropic",
    apiModelName: "claude-haiku-5-5",
    displayName: "Claude Haiku 5.5",
    tier: "small",
    shortNote: "Ultra-low latency & high-throughput workloads",
    officialPricingUrl: "https://www.anthropic.com/pricing",
  },

  // Google (Gemini)
  // Audit fix (2026-12-21): `gemini-3-pro-preview` was deprecated/shut down on 2026-03-09.
  // Replaced with active successor `gemini-3.1-pro-preview`.
  {
    id: "google:gemini-3.1-pro-preview",
    provider: "google",
    providerDisplayName: "Google (Gemini)",
    apiModelName: "gemini-3.1-pro-preview",
    displayName: "Gemini 3.1 Pro",
    tier: "flagship",
    shortNote: "Frontier multimodal reasoning & long context (replaces retired 3 Pro Preview)",
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "google:gemini-3.8-flash",
    provider: "google",
    providerDisplayName: "Google (Gemini)",
    apiModelName: "gemini-3.8-flash",
    displayName: "Gemini 3.8 Flash",
    tier: "mid",
    shortNote: "Fast general-purpose workhorse",
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "google:gemini-3.5-flash-lite",
    provider: "google",
    providerDisplayName: "Google (Gemini)",
    apiModelName: "gemini-3.5-flash-lite",
    displayName: "Gemini 3.5 Flash-Lite",
    tier: "small",
    shortNote: "High-volume, low-cost classification & routing",
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  // Mistral
  {
    id: "mistral:mistral-large-latest",
    provider: "mistral",
    providerDisplayName: "Mistral",
    apiModelName: "mistral-large-latest",
    displayName: "Mistral Large (Latest)",
    tier: "flagship",
    shortNote: "Flagship reasoning & multilingual capability",
    officialPricingUrl: "https://mistral.ai/pricing",
  },
  {
    id: "mistral:mistral-small-latest",
    provider: "mistral",
    providerDisplayName: "Mistral",
    apiModelName: "mistral-small-latest",
    displayName: "Mistral Small (Latest)",
    tier: "mid",
    shortNote: "Efficient mid-size general API model",
    officialPricingUrl: "https://mistral.ai/pricing",
  },
  {
    id: "mistral:ministral-8b-latest",
    provider: "mistral",
    providerDisplayName: "Mistral",
    apiModelName: "ministral-8b-latest",
    displayName: "Ministral 8B",
    tier: "small",
    shortNote: "Compact low-latency extraction & edge workloads",
    officialPricingUrl: "https://mistral.ai/pricing",
  },

  // DeepSeek
  // Audit fix (2026-12-21): Official docs list `deepseek-v4-pro` and `deepseek-flash`
  // (`deepseek-v4-flash` and `deepseek-chat` are legacy aliases routed to `deepseek-flash`).
  {
    id: "deepseek:deepseek-v4-pro",
    provider: "deepseek",
    providerDisplayName: "DeepSeek",
    apiModelName: "deepseek-v4-pro",
    displayName: "DeepSeek V4 Pro",
    tier: "flagship",
    shortNote: "Flagship reasoning with peak/off-peak pricing",
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  {
    id: "deepseek:deepseek-flash",
    provider: "deepseek",
    providerDisplayName: "DeepSeek",
    apiModelName: "deepseek-flash",
    displayName: "DeepSeek V4.1 Flash",
    tier: "mid",
    shortNote: "Active Flash endpoint (V4.1-Flash) with auto-caching",
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  {
    id: "deepseek:deepseek-chat",
    provider: "deepseek",
    providerDisplayName: "DeepSeek",
    apiModelName: "deepseek-chat",
    displayName: "DeepSeek Chat (Alias → Flash)",
    tier: "small",
    shortNote: "Legacy non-thinking alias billed at Flash rates",
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },

  // Open-Weight Hosted (Meta Llama via Together AI)
  // Audit fix (2026-12-21): Exact serverless FP8 ID for Maverick pricing on Together AI.
  {
    id: "meta_hosted:Llama-4-Maverick-17B-128E-Instruct-FP8",
    provider: "meta_hosted",
    providerDisplayName: "Meta Llama (Together AI)",
    apiModelName: "meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8",
    displayName: "Llama 4 Maverick (17B-128E FP8)",
    tier: "flagship",
    shortNote: "Open-weight MoE flagship served serverless (FP8)",
    officialPricingUrl: "https://www.together.ai/pricing",
  },
  {
    id: "meta_hosted:Llama-4-Scout-17B-16E-Instruct",
    provider: "meta_hosted",
    providerDisplayName: "Meta Llama (Together AI)",
    apiModelName: "meta-llama/Llama-4-Scout-17B-16E-Instruct",
    displayName: "Llama 4 Scout (17B-16E)",
    tier: "mid",
    shortNote: "Balanced open-weight long-context workhorse",
    officialPricingUrl: "https://www.together.ai/pricing",
  },
  {
    id: "meta_hosted:Meta-Llama-3.1-8B-Instruct-Turbo",
    provider: "meta_hosted",
    providerDisplayName: "Meta Llama (Together AI)",
    apiModelName: "meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo",
    displayName: "Llama 3.1 8B Instruct Turbo",
    tier: "small",
    shortNote: "Lowest-cost high-throughput open-weight model",
    officialPricingUrl: "https://www.together.ai/pricing",
  },
];

export const MODEL_BY_ID: Map<string, ModelCatalogEntry> = new Map(
  MODEL_CATALOG.map((model) => [model.id, model])
);

export function getModelsByProvider(provider: ProviderId): ModelCatalogEntry[] {
  return MODEL_CATALOG.filter((m) => m.provider === provider);
}

export function getDefaultModelForProvider(
  provider: ProviderId,
  tier: ModelTier = "flagship"
): ModelCatalogEntry {
  const models = getModelsByProvider(provider);
  const match = models.find((m) => m.tier === tier) ?? models[0];
  if (!match) {
    throw new Error(`No models configured for provider: ${provider}`);
  }
  return match;
}

export function getModelCatalogEntry(modelId: string): ModelCatalogEntry | undefined {
  return MODEL_BY_ID.get(modelId);
}

export const ALL_MODEL_IDS = MODEL_CATALOG.map((m) => m.id);
