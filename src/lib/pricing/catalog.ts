import type { ModelPricing, PricingSourceMeta, ProviderId } from "@/types";

/** Date on which every active price in this catalog was verified against official docs. */
export const PRICING_VERSION = "2026-12-21";

const OPENAI_PRICING_URL = "https://openai.com/api/pricing";
const ANTHROPIC_PRICING_URL = "https://www.anthropic.com/pricing";
const GOOGLE_PRICING_URL = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL_PRICING_URL = "https://mistral.ai/pricing";
const DEEPSEEK_PRICING_URL = "https://api-docs.deepseek.com/quick_start/pricing";
const TOGETHER_PRICING_URL = "https://www.together.ai/pricing";

const ARTIFICIAL_ANALYSIS_URL = "https://artificialanalysis.ai/";
const LIVEBENCH_URL = "https://livebench.ai/";
const SWE_BENCH_URL = "https://www.swebench.com/";

/**
 * Verified per-token pricing catalog — STRICTLY SEPARATED from calculation logic.
 * Every numeric rate traces to PRICING_SOURCES.md (checked 2026-12-21).
 * Every taskQualityTier mapping traces to MODEL_TIERS.md.
 *
 * Honesty rules:
 * - Unsupported or unverified caching/batch discounts are explicitly `null`.
 * - DeepSeek uses conservative Peak rates as baseline and `batchDiscountPct: null`
 *   (no separate async Batch API exists; Off-Peak scheduling note documented).
 * - Together AI Llama models use `batchDiscountPct: null` (50% batch discount on
 *   Together applies to selected models, not universally to serverless Llama chat)
 *   and `cacheReadPer1M: null` (serverless cache is best-effort/no guaranteed rate).
 * - Gemini 3.8 Flash reflects the active introductory rate ($0.75/$3.75 through
 *   2026-12-31) with explicit note about the scheduled 2027-01-01 change ($1.50/$7.50).
 */
export const MODEL_PRICING_CATALOG: ModelPricing[] = [
  // ── OpenAI ────────────────────────────────────────────────────────────────
  {
    id: "openai:gpt-6.3-astra",
    provider: "openai",
    providerDisplayName: "OpenAI",
    displayName: "GPT-6.3 Astra",
    tier: "flagship",
    pricingStatus: "verified",
    inputPer1M: 8.0,
    outputPer1M: 40.0,
    cacheReadPer1M: 0.4,
    cacheWritePer1M: 10.0, // 30m cache write TTL (12h is $20.00/1M)
    minCachePrefixTokens: 1024,
    longContextTier: {
      thresholdInputTokens: 272_000,
      inputPer1M: 16.0,
      outputPer1M: 60.0,
      cacheReadPer1M: 0.8,
      cacheWritePer1M: 20.0,
    },
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    sourceUrl: OPENAI_PRICING_URL,
    benchmarkSourceUrl: SWE_BENCH_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Short context (<=272k input). Long context (>272k) is $16/$60 per 1M. Data residency adds 10%.",
    cacheNotes: "30m cache write $10.00/1M (1.25x); cached input read $0.40/1M (0.05x). 12h write is $20.00/1M.",
    batchNotes: "50% off via 24h Batch API (background 2h window: 30% off; 8h window: 40% off). Modeled conservatively without stacking on cache.",
  },
  {
    id: "openai:gpt-6.2-sol",
    provider: "openai",
    providerDisplayName: "OpenAI",
    displayName: "GPT-6.2 Sol",
    tier: "mid",
    pricingStatus: "verified",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.1,
    cacheWritePer1M: 2.5,
    minCachePrefixTokens: 1024,
    longContextTier: {
      thresholdInputTokens: 272_000,
      inputPer1M: 4.0,
      outputPer1M: 15.0,
      cacheReadPer1M: 0.2,
      cacheWritePer1M: 5.0,
    },
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    sourceUrl: OPENAI_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Everyday workhorse <=272k input ($4/$15 above 272k).",
    cacheNotes: "30m cache write $2.50/1M; cached input read $0.10/1M (95% read discount).",
    batchNotes: "50% off via 24h Batch API (background 2h: 30%, 8h: 40%).",
  },
  {
    id: "openai:gpt-6-luna",
    provider: "openai",
    providerDisplayName: "OpenAI",
    displayName: "GPT-6 Luna",
    tier: "small",
    pricingStatus: "verified",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheReadPer1M: 0.01,
    cacheWritePer1M: 0.125,
    minCachePrefixTokens: 1024,
    longContextTier: {
      thresholdInputTokens: 272_000,
      inputPer1M: 0.2,
      outputPer1M: 0.75,
      cacheReadPer1M: 0.02,
      cacheWritePer1M: 0.25,
    },
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    sourceUrl: OPENAI_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "High-volume efficient tier <=272k input ($0.20/$0.75 above 272k).",
    cacheNotes: "30m cache write $0.125/1M; cached input read $0.01/1M (90% read discount).",
    batchNotes: "50% off via 24h Batch API.",
  },

  // ── Anthropic ─────────────────────────────────────────────────────────────
  {
    id: "anthropic:claude-opus-5-5",
    provider: "anthropic",
    providerDisplayName: "Anthropic",
    displayName: "Claude Opus 5.5",
    tier: "flagship",
    pricingStatus: "verified",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: 5.0, // 5m TTL write (1.25x); 1h TTL is 2x ($8.00/1M)
    minCachePrefixTokens: 1024,
    longContextTier: null,
    batchDiscountPct: 0.5,
    batchStacksWithCaching: true,
    taskQualityTier: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    sourceUrl: ANTHROPIC_PRICING_URL,
    benchmarkSourceUrl: SWE_BENCH_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "1M context window. US-only inference_geo adds 1.1x multiplier.",
    cacheNotes: "5m TTL write $5.00/1M (1.25x); cache read $0.20/1M (0.05x). 1h TTL write is 2x ($8.00/1M).",
    batchNotes: "50% off all token types via Batch API; stacks cleanly with prompt caching.",
  },
  {
    id: "anthropic:claude-sonnet-5-5",
    provider: "anthropic",
    providerDisplayName: "Anthropic",
    displayName: "Claude Sonnet 5.5",
    tier: "mid",
    pricingStatus: "verified",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.1,
    cacheWritePer1M: 2.5,
    minCachePrefixTokens: 1024,
    longContextTier: null,
    batchDiscountPct: 0.5,
    batchStacksWithCaching: true,
    taskQualityTier: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 2,
      code_generation: 3,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    sourceUrl: ANTHROPIC_PRICING_URL,
    benchmarkSourceUrl: SWE_BENCH_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "1M context window. Balanced workhorse; US-only inference_geo adds 1.1x.",
    cacheNotes: "5m TTL write $2.50/1M (1.25x); cache read $0.10/1M (0.05x).",
    batchNotes: "50% off all token types via Batch API; stacks with prompt caching.",
  },
  {
    id: "anthropic:claude-haiku-5-5",
    provider: "anthropic",
    providerDisplayName: "Anthropic",
    displayName: "Claude Haiku 5.5",
    tier: "small",
    pricingStatus: "verified",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheReadPer1M: 0.01,
    cacheWritePer1M: 0.125,
    minCachePrefixTokens: 1024,
    longContextTier: {
      thresholdInputTokens: 100_000,
      inputPer1M: 0.5,
      outputPer1M: 2.5,
      cacheReadPer1M: 0.05,
      cacheWritePer1M: 0.625,
    },
    batchDiscountPct: 0.5,
    batchStacksWithCaching: true,
    taskQualityTier: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    sourceUrl: ANTHROPIC_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "<=100k input is $0.10/$0.50 per 1M. >100k scales to $0.50/$2.50 per 1M.",
    cacheNotes: "5m TTL write 1.25x ($0.125/1M); cache read $0.01/1M (<=100k).",
    batchNotes: "50% off via Batch API; stacks with prompt caching.",
  },

  // ── Google (Gemini) ───────────────────────────────────────────────────────
  {
    id: "google:gemini-3.1-pro-preview",
    provider: "google",
    providerDisplayName: "Google (Gemini)",
    displayName: "Gemini 3.1 Pro",
    tier: "flagship",
    pricingStatus: "verified",
    inputPer1M: 2.0,
    outputPer1M: 12.0,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: 2.0, // Standard input rate + separate hourly storage fee
    minCachePrefixTokens: 2048,
    longContextTier: {
      thresholdInputTokens: 200_000,
      inputPer1M: 4.0,
      outputPer1M: 18.0,
      cacheReadPer1M: 0.4,
      cacheWritePer1M: 4.0,
    },
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 3,
    },
    sourceUrl: GOOGLE_PRICING_URL,
    benchmarkSourceUrl: LIVEBENCH_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Replaces retired gemini-3-pro-preview (shut down 2026-03-09). <=200k input is $2/$12; >200k is $4/$18.",
    cacheNotes: "Cache read $0.20/1M (<=200k). Write billed at standard input rate; hourly token storage fee excluded from per-request math.",
    batchNotes: "50% off via Paid-tier Batch API.",
  },
  {
    id: "google:gemini-3.8-flash",
    provider: "google",
    providerDisplayName: "Google (Gemini)",
    displayName: "Gemini 3.8 Flash",
    tier: "mid",
    pricingStatus: "introductory_expiring",
    inputPer1M: 0.75,
    outputPer1M: 3.75,
    cacheReadPer1M: 0.075,
    cacheWritePer1M: 0.75,
    minCachePrefixTokens: 1024,
    longContextTier: null,
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    sourceUrl: GOOGLE_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "INTRODUCTORY RATE active through 2026-12-31 ($0.75/$3.75). Doubles to $1.50/$7.50 (cache read $0.15) on 2027-01-01.",
    cacheNotes: "Context caching read $0.075/1M (10% of intro input rate). Write billed at standard input; hourly storage billed separately.",
    batchNotes: "50% off via Paid-tier Batch API.",
  },
  {
    id: "google:gemini-3.5-flash-lite",
    provider: "google",
    providerDisplayName: "Google (Gemini)",
    displayName: "Gemini 3.5 Flash-Lite",
    tier: "small",
    pricingStatus: "verified",
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    cacheReadPer1M: 0.03,
    cacheWritePer1M: 0.3,
    minCachePrefixTokens: 1024,
    longContextTier: null,
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 1,
      classification_extraction: 2,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    sourceUrl: GOOGLE_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Paid-tier rates shown. Note output rate ($2.50/1M) is higher than ultra-budget small peers (e.g. Haiku 5.5 / Luna).",
    cacheNotes: "Context caching read $0.03/1M (10% of input). Requires Paid tier.",
    batchNotes: "50% off via Paid-tier Batch API.",
  },

  // ── Mistral ───────────────────────────────────────────────────────────────
  {
    id: "mistral:mistral-large-latest",
    provider: "mistral",
    providerDisplayName: "Mistral",
    displayName: "Mistral Large (Latest)",
    tier: "flagship",
    pricingStatus: "verified",
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    cacheReadPer1M: 0.07,
    cacheWritePer1M: null, // No separate write surcharge documented
    minCachePrefixTokens: 64,
    longContextTier: null,
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 2,
      rag_qa: 3,
      agentic_multistep: 2,
    },
    sourceUrl: MISTRAL_PRICING_URL,
    benchmarkSourceUrl: LIVEBENCH_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Global endpoint pricing. EU/US regional data-zone endpoints add ~10% uplift.",
    cacheNotes: "Automatic/keyed prefix caching billed at 10% of input ($0.07/1M) with no separate write surcharge listed.",
    batchNotes: "50% off via Mistral Batch API (.jsonl async processing).",
  },
  {
    id: "mistral:mistral-small-latest",
    provider: "mistral",
    providerDisplayName: "Mistral",
    displayName: "Mistral Small (Latest)",
    tier: "mid",
    pricingStatus: "verified",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: 0.015,
    cacheWritePer1M: null,
    minCachePrefixTokens: 64,
    longContextTier: null,
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    sourceUrl: MISTRAL_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Global endpoint pricing (EU/US data-zone adds ~10%).",
    cacheNotes: "Mistral prompt caching docs bill cached input at 10% of standard input ($0.015/1M).",
    batchNotes: "50% off via Mistral Batch API.",
  },
  {
    id: "mistral:ministral-8b-latest",
    provider: "mistral",
    providerDisplayName: "Mistral",
    displayName: "Ministral 8B",
    tier: "small",
    pricingStatus: "verified",
    inputPer1M: 0.15,
    outputPer1M: 0.15,
    cacheReadPer1M: 0.015,
    cacheWritePer1M: null,
    minCachePrefixTokens: 64,
    longContextTier: null,
    batchDiscountPct: 0.5,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    sourceUrl: MISTRAL_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Compact 8B model; symmetric $0.15 input/output pricing.",
    cacheNotes: "Cached input at 10% of standard input ($0.015/1M).",
    batchNotes: "50% off via Mistral Batch API.",
  },

  // ── DeepSeek ──────────────────────────────────────────────────────────────
  // Conservative baseline: PEAK rates (Off-Peak is 50% lower outside 01-04 & 06-10 UTC Mon-Fri).
  // No separate async Batch API exists, so batchDiscountPct is strictly null.
  {
    id: "deepseek:deepseek-v4-pro",
    provider: "deepseek",
    providerDisplayName: "DeepSeek",
    displayName: "DeepSeek V4 Pro",
    tier: "flagship",
    pricingStatus: "verified",
    inputPer1M: 1.32, // Peak cache-miss rate (Off-peak: $0.66)
    outputPer1M: 3.96, // Peak output rate (Off-peak: $1.98)
    cacheReadPer1M: 0.044, // Peak cache-hit rate (Off-peak: $0.022)
    cacheWritePer1M: null, // Automatic prefix cache, no separate write fee
    minCachePrefixTokens: 64,
    longContextTier: null,
    batchDiscountPct: null, // No async Batch API product tier
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 3,
      classification_extraction: 3,
      summarisation: 3,
      code_generation: 3,
      rag_qa: 3,
      agentic_multistep: 2,
    },
    sourceUrl: DEEPSEEK_PRICING_URL,
    benchmarkSourceUrl: LIVEBENCH_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Conservative PEAK rates shown ($1.32/$3.96). OFF-PEAK (all weekends + outside 01-04/06-10 UTC Mon-Fri) is 50% cheaper ($0.66/$1.98).",
    cacheNotes: "Automatic prefix cache hit $0.044/1M peak ($0.022 off-peak) — ~97% read discount, zero write fee.",
    batchNotes: "Unsupported: DeepSeek offers NO separate Batch API discount. Users can instead schedule async jobs during Off-Peak hours manually.",
  },
  {
    id: "deepseek:deepseek-flash",
    provider: "deepseek",
    providerDisplayName: "DeepSeek",
    displayName: "DeepSeek V4.1 Flash",
    tier: "mid",
    pricingStatus: "verified",
    inputPer1M: 0.3, // Peak cache-miss rate (Off-peak: $0.15)
    outputPer1M: 1.2, // Peak output rate (Off-peak: $0.60)
    cacheReadPer1M: 0.006, // Peak cache-hit rate (Off-peak: $0.003)
    cacheWritePer1M: null,
    minCachePrefixTokens: 64,
    longContextTier: null,
    batchDiscountPct: null,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    sourceUrl: DEEPSEEK_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Active endpoint served by DeepSeek-V4.1-Flash-1214. Conservative PEAK rates shown ($0.30/$1.20); Off-Peak is $0.15/$0.60.",
    cacheNotes: "Automatic prefix cache hit $0.006/1M peak ($0.003 off-peak) — ~98% read discount, zero write fee.",
    batchNotes: "Unsupported: DeepSeek offers NO separate Batch API discount.",
  },
  {
    id: "deepseek:deepseek-chat",
    provider: "deepseek",
    providerDisplayName: "DeepSeek",
    displayName: "DeepSeek Chat (Alias → Flash)",
    tier: "small",
    pricingStatus: "legacy_alias",
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    cacheReadPer1M: 0.006,
    cacheWritePer1M: null,
    minCachePrefixTokens: 64,
    longContextTier: null,
    batchDiscountPct: null,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    sourceUrl: DEEPSEEK_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Legacy non-thinking alias routed to and billed identically as `deepseek-flash` (Peak $0.30/$1.20; Off-Peak $0.15/$0.60).",
    cacheNotes: "Automatic prefix cache hit $0.006/1M peak ($0.003 off-peak).",
    batchNotes: "Unsupported: DeepSeek offers NO separate Batch API discount.",
  },

  // ── Meta Llama (Hosted — Together AI Serverless) ───────────────────────────
  {
    id: "meta_hosted:Llama-4-Maverick-17B-128E-Instruct-FP8",
    provider: "meta_hosted",
    providerDisplayName: "Meta Llama (Together AI)",
    displayName: "Llama 4 Maverick (17B-128E FP8)",
    tier: "flagship",
    pricingStatus: "verified",
    inputPer1M: 0.27,
    outputPer1M: 0.85,
    cacheReadPer1M: null, // Best-effort serverless cache; no guaranteed cached rate verified per SKU
    cacheWritePer1M: null,
    minCachePrefixTokens: null,
    longContextTier: null,
    batchDiscountPct: null, // Together's 50% batch discount applies to selected SKUs, not verified for Llama chat
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 2,
      classification_extraction: 3,
      summarisation: 2,
      code_generation: 2,
      rag_qa: 2,
      agentic_multistep: 2,
    },
    sourceUrl: TOGETHER_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Serverless FP8 endpoint (17B active / 400B total MoE). Judgment: placed at tier 2 on chat/code/agentic vs top proprietary flagships.",
    cacheNotes: "Set null conservatively: Together serverless cache is best-effort/short-lived with no guaranteed retention SLA.",
    batchNotes: "Set null conservatively: Together Batch API runs async jobs, but the 50% discount applies only to selected SKUs (not verified for serverless Llama chat).",
  },
  {
    id: "meta_hosted:Llama-4-Scout-17B-16E-Instruct",
    provider: "meta_hosted",
    providerDisplayName: "Meta Llama (Together AI)",
    displayName: "Llama 4 Scout (17B-16E)",
    tier: "mid",
    pricingStatus: "verified",
    inputPer1M: 0.18,
    outputPer1M: 0.59,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    minCachePrefixTokens: null,
    longContextTier: null,
    batchDiscountPct: null,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 2,
      classification_extraction: 2,
      summarisation: 2,
      code_generation: 1,
      rag_qa: 2,
      agentic_multistep: 1,
    },
    sourceUrl: TOGETHER_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Serverless endpoint (17B active / 109B total MoE).",
    cacheNotes: "Set null conservatively (best-effort serverless cache, no guaranteed SKU discount verified).",
    batchNotes: "Set null conservatively (50% batch discount not verified for Llama chat SKU).",
  },
  {
    id: "meta_hosted:Meta-Llama-3.1-8B-Instruct-Turbo",
    provider: "meta_hosted",
    providerDisplayName: "Meta Llama (Together AI)",
    displayName: "Llama 3.1 8B Instruct Turbo",
    tier: "small",
    pricingStatus: "verified",
    inputPer1M: 0.18,
    outputPer1M: 0.18,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    minCachePrefixTokens: null,
    longContextTier: null,
    batchDiscountPct: null,
    batchStacksWithCaching: false,
    taskQualityTier: {
      chat: 1,
      classification_extraction: 1,
      summarisation: 1,
      code_generation: 1,
      rag_qa: 1,
      agentic_multistep: 1,
    },
    sourceUrl: TOGETHER_PRICING_URL,
    benchmarkSourceUrl: ARTIFICIAL_ANALYSIS_URL,
    lastVerified: PRICING_VERSION,
    pricingNotes: "Symmetric $0.18/1M input & output serverless Turbo tier.",
    cacheNotes: "Set null conservatively (no guaranteed cached rate verified).",
    batchNotes: "Set null conservatively (50% batch discount not verified for Llama chat SKU).",
  },
];

export const MODEL_PRICING_BY_ID: Map<string, ModelPricing> = new Map(
  MODEL_PRICING_CATALOG.map((entry) => [entry.id, entry])
);

export function getModelPricing(modelId: string): ModelPricing | undefined {
  return MODEL_PRICING_BY_ID.get(modelId);
}

export function getPricingSourceMeta(providersUsed: ProviderId[]): PricingSourceMeta {
  const uniqueProviders = new Set(providersUsed);
  const sources: PricingSourceMeta["sources"] = [];

  for (const model of MODEL_PRICING_CATALOG) {
    if (
      uniqueProviders.has(model.provider) &&
      !sources.some((s) => s.provider === model.provider)
    ) {
      let note: string | undefined;
      if (model.provider === "deepseek") {
        note = "Conservative Peak rates used as baseline; no Batch API discount exists.";
      } else if (model.provider === "google") {
        note = "Gemini 3.8 Flash uses intro rate expiring 2026-12-31 ($1.50/$7.50 starting 2027-01-01).";
      } else if (model.provider === "meta_hosted") {
        note = "Serverless caching & batch discounts set null conservatively where unverified per SKU.";
      }

      sources.push({
        provider: model.provider,
        displayName: model.providerDisplayName,
        officialPricingUrl: model.sourceUrl,
        lastVerified: model.lastVerified,
        note,
      });
    }
  }

  return {
    pricingVersion: PRICING_VERSION,
    currency: "USD",
    sources,
    meterlineOfferDisclosure:
      "Meterline committed capacity (flat 20% discount off remaining list-price spend) is a hypothetical commercial assumption from the assignment brief, not a verified provider list price.",
  };
}
