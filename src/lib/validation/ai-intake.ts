import { z } from "zod";
import { LIMITS } from "@/config/app";
import {
  getDefaultModelForProvider,
  getModelCatalogEntry,
} from "@/lib/pricing/models";
import type { ProviderId, WorkloadLineInput } from "@/types";
import {
  providerIdSchema,
  qualityRequirementSchema,
  taskTypeSchema,
} from "./pricing";

export const INFERABLE_FIELD_NAMES = [
  "name",
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "batchEligiblePct",
] as const;

export const aiExtractedLineSchema = z.object({
  name: z.string().trim().min(1).max(LIMITS.maxWorkloadNameChars),
  provider: providerIdSchema,
  modelId: z.string().trim().min(1).max(160),
  requestsPerMonth: z
    .number()
    .int()
    .min(1)
    .max(LIMITS.maxRequestsPerMonth),
  avgInputTokens: z
    .number()
    .int()
    .min(1)
    .max(LIMITS.maxTokensPerRequest),
  avgOutputTokens: z
    .number()
    .int()
    .min(0)
    .max(LIMITS.maxTokensPerRequest),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z.number().min(0).max(100),
  batchEligiblePct: z.number().min(0).max(100),
  inferredFields: z.array(z.string().max(64)).default([]),
  confidenceNote: z.string().trim().max(400).default(""),
});

export const aiIntakePayloadSchema = z.object({
  workloads: z.array(aiExtractedLineSchema).min(1).max(LIMITS.maxWorkloadLines),
  warnings: z.array(z.string().max(300)).default([]),
});

export type AiIntakeRawPayload = z.infer<typeof aiIntakePayloadSchema>;

export interface NormalizedIntakeResult {
  workloads: WorkloadLineInput[];
  warnings: string[];
}

function stripMarkdownJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function inferTierFromLegacyAlias(
  rawModelId: string
): "flagship" | "mid" | "small" {
  const lower = rawModelId.toLowerCase();
  if (
    lower.includes("mini") ||
    lower.includes("nano") ||
    lower.includes("luna") ||
    lower.includes("lite") ||
    lower.includes("haiku") ||
    lower.includes("8b") ||
    lower.includes("ministral")
  ) {
    return "small";
  }
  if (
    lower.includes("sonnet") ||
    lower.includes("sol") ||
    lower.includes("flash") ||
    lower.includes("small") ||
    lower.includes("scout")
  ) {
    return "mid";
  }
  return "flagship";
}

const LEGACY_MODEL_REDIRECTS: Record<string, string> = {
  "google:gemini-3-pro-preview": "google:gemini-3.1-pro-preview",
  "deepseek:deepseek-v4-flash": "deepseek:deepseek-flash",
  "meta_hosted:Llama-4-Maverick-17B-128E-Instruct":
    "meta_hosted:Llama-4-Maverick-17B-128E-Instruct-FP8",
};

function createServerLineId(index: number): string {
  return `ai-${Date.now().toString(36)}-${index + 1}`;
}

/**
 * Validates raw JSON text returned by Gemini against our strict Zod schema
 * and normalizes model IDs against the verified 6-provider catalog.
 *
 * Guarantees:
 * - Throws descriptive Validation error if JSON is malformed or schema-invalid.
 * - Never allows an unknown/hallucinated model ID into the UI or calculator.
 * - Automatically tags normalized model IDs in `inferredFields` with a warning.
 */
export function parseAndNormalizeAiIntake(
  rawText: string
): NormalizedIntakeResult {
  const cleaned = stripMarkdownJsonFence(rawText);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new Error("AI response was not valid JSON.");
  }

  const validated = aiIntakePayloadSchema.safeParse(parsedJson);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    const location = firstIssue?.path.length
      ? `${firstIssue.path.join(".")}: `
      : "";
    throw new Error(
      `AI response failed schema validation (${location}${firstIssue?.message ?? "invalid shape"}).`
    );
  }

  const warnings = [...validated.data.warnings];
  const normalizedWorkloads: WorkloadLineInput[] = validated.data.workloads.map(
    (line, idx) => {
      const inferredSet = new Set(
        line.inferredFields.filter((f) =>
          (INFERABLE_FIELD_NAMES as readonly string[]).includes(f)
        )
      );

      let finalProvider: ProviderId = line.provider;
      let finalModelId = line.modelId;

      const redirectedId = LEGACY_MODEL_REDIRECTS[line.modelId] ?? line.modelId;
      const exactMatch = getModelCatalogEntry(redirectedId);
      if (redirectedId !== line.modelId && exactMatch) {
        finalProvider = exactMatch.provider;
        finalModelId = exactMatch.id;
        inferredSet.add("modelId");
        warnings.push(
          `"${line.name}": updated legacy/alias model "${line.modelId}" to active model "${exactMatch.displayName}".`
        );
      } else if (!exactMatch) {
        const tier = inferTierFromLegacyAlias(line.modelId);
        const fallback = getDefaultModelForProvider(line.provider, tier);
        finalProvider = fallback.provider;
        finalModelId = fallback.id;
        inferredSet.add("modelId");
        warnings.push(
          `"${line.name}": mapped unrecognized model "${line.modelId}" to closest ${fallback.providerDisplayName} ${tier} model (${fallback.displayName}). Please verify.`
        );
      } else if (exactMatch.provider !== line.provider) {
        finalProvider = exactMatch.provider;
        inferredSet.add("provider");
      }

      return {
        id: createServerLineId(idx),
        name: line.name,
        provider: finalProvider,
        modelId: finalModelId,
        requestsPerMonth: line.requestsPerMonth,
        avgInputTokens: line.avgInputTokens,
        avgOutputTokens: line.avgOutputTokens,
        taskType: line.taskType,
        qualityRequirement: line.qualityRequirement,
        repeatedPrefixPct: Math.round(line.repeatedPrefixPct),
        batchEligiblePct: Math.round(line.batchEligiblePct),
        wasAiInferred: true,
        inferredFields: Array.from(inferredSet),
        confidenceNote: line.confidenceNote,
      };
    }
  );

  return {
    workloads: normalizedWorkloads,
    warnings,
  };
}
