import { z } from "zod";
import { LIMITS } from "@/config/app";
import {
  leadIntentSchema,
  monthlySpendBandSchema,
  providerIdSchema,
  qualityRequirementSchema,
  taskTypeSchema,
  tokenUsageSchema,
} from "./pricing";

export const workloadLineInputSchema = tokenUsageSchema.extend({
  id: z.string().min(1).max(64),
  name: z.string().trim().max(LIMITS.maxWorkloadNameChars).default(""),
  provider: providerIdSchema,
  modelId: z.string().min(1).max(120),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z.number().min(0).max(100),
  batchEligiblePct: z.number().min(0).max(100),
  wasAiInferred: z.boolean().optional(),
  inferredFields: z.array(z.string().max(64)).optional(),
  confidenceNote: z.string().max(400).optional(),
});

export const workloadListSchema = z
  .array(workloadLineInputSchema)
  .min(1, "Add at least one workload line")
  .max(
    LIMITS.maxWorkloadLines,
    `You can compare up to ${LIMITS.maxWorkloadLines} workload lines at once`
  );

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe your workload in at least a short sentence.")
    .max(
      LIMITS.maxIntakeInputChars,
      `Description must be ${LIMITS.maxIntakeInputChars} characters or fewer.`
    ),
});

export const analyzeRequestSchema = z.object({
  workloads: workloadListSchema,
});

export const createReportRequestSchema = z.object({
  email: z.email("Please enter a valid email address").max(254),
  companyName: z.string().trim().max(LIMITS.maxCompanyNameChars).optional().or(z.literal("")),
  role: z.string().trim().max(LIMITS.maxRoleChars).optional().or(z.literal("")),
  monthlySpendBand: monthlySpendBandSchema.optional(),
  intent: leadIntentSchema.default("save_report"),
  workloads: workloadListSchema,
});

export const createAlertRequestSchema = z.object({
  email: z.email("Please enter a valid email address").max(254),
  trackedModels: z.array(z.string().min(1).max(120)).min(1).max(LIMITS.maxWorkloadLines),
  reportSlug: z.string().trim().min(4).max(32).optional(),
});

export const apiErrorCodeSchema = z.enum([
  "RATE_LIMITED",
  "VALIDATION_ERROR",
  "AI_UNAVAILABLE",
  "DAILY_CAP_REACHED",
  "NOT_FOUND",
  "INTERNAL_ERROR",
]);

export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: apiErrorCodeSchema,
    message: z.string(),
    details: z
      .array(
        z.object({
          field: z.string().optional(),
          message: z.string(),
        })
      )
      .optional(),
  }),
});
