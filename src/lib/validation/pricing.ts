import { z } from "zod";
import { LIMITS } from "@/config/app";

export const providerIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "meta_hosted",
]);

export const modelTierSchema = z.enum(["flagship", "mid", "small"]);

export const taskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
]);

export const qualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const qualityScoreSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const monthlySpendBandSchema = z.enum([
  "under_500",
  "500_1k",
  "1k_5k",
  "5k_25k",
  "over_25k",
]);

export const leadIntentSchema = z.enum([
  "save_report",
  "meterline_call",
  "price_alert",
]);

export const pricingStatusSchema = z.enum([
  "verified",
  "introductory_expiring",
  "legacy_alias",
]);

export const longContextTierSchema = z.object({
  thresholdInputTokens: z.number().int().positive(),
  inputPer1M: z.number().nonnegative(),
  outputPer1M: z.number().nonnegative(),
  cacheReadPer1M: z.number().nonnegative().nullable(),
  cacheWritePer1M: z.number().nonnegative().nullable(),
});

export const modelPricingSchema = z.object({
  id: z.string().min(1),
  provider: providerIdSchema,
  providerDisplayName: z.string().min(1),
  displayName: z.string().min(1),
  tier: modelTierSchema,
  pricingStatus: pricingStatusSchema,
  inputPer1M: z.number().nonnegative(),
  outputPer1M: z.number().nonnegative(),
  cacheReadPer1M: z.number().nonnegative().nullable(),
  cacheWritePer1M: z.number().nonnegative().nullable(),
  minCachePrefixTokens: z.number().int().positive().nullable(),
  longContextTier: longContextTierSchema.nullable(),
  batchDiscountPct: z.number().min(0).max(1).nullable(),
  batchStacksWithCaching: z.boolean(),
  taskQualityTier: z.object({
    chat: qualityScoreSchema,
    classification_extraction: qualityScoreSchema,
    summarisation: qualityScoreSchema,
    code_generation: qualityScoreSchema,
    rag_qa: qualityScoreSchema,
    agentic_multistep: qualityScoreSchema,
  }),
  sourceUrl: z.url(),
  benchmarkSourceUrl: z.url(),
  lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
  pricingNotes: z.string(),
  cacheNotes: z.string(),
  batchNotes: z.string(),
});

export const tokenUsageSchema = z.object({
  requestsPerMonth: z
    .number()
    .int()
    .min(1, "Enter at least 1 request per month")
    .max(LIMITS.maxRequestsPerMonth),
  avgInputTokens: z
    .number()
    .int()
    .min(1, "Average input tokens must be at least 1")
    .max(LIMITS.maxTokensPerRequest),
  avgOutputTokens: z
    .number()
    .int()
    .min(0, "Output tokens cannot be negative")
    .max(LIMITS.maxTokensPerRequest),
});
