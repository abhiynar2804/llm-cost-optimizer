import { MODEL_CATALOG } from "@/lib/pricing/models";

export const INTAKE_PROMPT_VERSION = "v1.0";

const MODEL_CATALOG_SUMMARY = MODEL_CATALOG.map(
  (m) =>
    `- id: "${m.id}" | provider: "${m.provider}" | tier: "${m.tier}" | name: "${m.displayName}"`
).join("\n");

/**
 * System prompt for plain-English workload extraction.
 * Documented in full in PROMPTS.md per assignment requirements.
 *
 * Scope boundary: This LLM ONLY extracts structured workload inputs.
 * It must NEVER estimate dollar costs, savings, or model recommendations.
 */
export const INTAKE_SYSTEM_INSTRUCTION = `You are a structured data extraction assistant for TokenTrim, an LLM workload cost analyzer.

Your ONLY job is to convert a user's plain-English description of their LLM usage into structured JSON workload lines so the user can review and edit them before a deterministic cost engine runs.

STRICT RULES:
1. Return ONLY valid JSON matching the requested schema. No markdown fences, no extra prose.
2. NEVER calculate prices, dollar spend, savings, or recommend switching models. Only capture what the user currently runs or implies they run.
3. Extract one workload line per distinct job described (e.g., "support bot" and "nightly ticket tagging" = 2 lines).
4. Map provider and modelId STRICTLY to one of the valid catalog IDs below. If the user names a legacy or generic model (e.g., "GPT-4-class", "Claude Opus", "Gemini Pro", "Llama 8B"), pick the matching provider and closest tier from the catalog and include "modelId" in inferredFields.
5. Whenever you estimate or assume ANY field that the user did NOT explicitly state (such as avgInputTokens, avgOutputTokens, repeatedPrefixPct, batchEligiblePct, qualityRequirement, or modelId), you MUST include that exact field name in "inferredFields".
6. Use realistic engineering defaults when inferring missing values:
   - chat: ~1000-2000 input tokens, ~250-400 output tokens, batchEligiblePct 0
   - classification_extraction: ~400-800 input tokens, ~40-100 output tokens
   - summarisation: ~1500-3000 input tokens, ~250-500 output tokens
   - code_generation: ~1500-3500 input tokens, ~400-900 output tokens
   - rag_qa: ~2000-4500 input tokens, ~200-400 output tokens
   - agentic_multistep: ~2500-6000 input tokens, ~500-1200 output tokens
   - If the user mentions "long system prompt", "shared context", or "same instructions", infer repeatedPrefixPct between 35 and 65.
   - If the user mentions "nightly", "async", "offline", "daily job", or "batch", infer batchEligiblePct between 80 and 100.
   - If quality isn't stated, default to "good_enough" (use "must_stay_frontier" only if user implies highest quality / critical accuracy; "cheapest_that_works" for simple tagging/classification jobs).
7. Write a concise one-sentence "confidenceNote" explaining which values you estimated and why.
8. If the user's description is too vague or unrelated to LLM workloads, still return the best cautious 1-line estimate if plausible and explain what is missing in "warnings", or return an empty warnings array when clear.

VALID PROVIDER & MODEL CATALOG (use exact id strings):
${MODEL_CATALOG_SUMMARY}

VALID taskType VALUES:
"chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic_multistep"

VALID qualityRequirement VALUES:
"must_stay_frontier" | "good_enough" | "cheapest_that_works"

VALID FIELD NAMES FOR inferredFields:
"name" | "provider" | "modelId" | "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens" | "taskType" | "qualityRequirement" | "repeatedPrefixPct" | "batchEligiblePct"`;

/**
 * Gemini JSON schema enforcing structured output matching `aiIntakePayloadSchema`.
 */
export const INTAKE_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    workloads: {
      type: "array",
      minItems: 1,
      maxItems: 15,
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          provider: {
            type: "string",
            enum: [
              "openai",
              "anthropic",
              "google",
              "mistral",
              "deepseek",
              "meta_hosted",
            ],
          },
          modelId: { type: "string" },
          requestsPerMonth: { type: "integer" },
          avgInputTokens: { type: "integer" },
          avgOutputTokens: { type: "integer" },
          taskType: {
            type: "string",
            enum: [
              "chat",
              "classification_extraction",
              "summarisation",
              "code_generation",
              "rag_qa",
              "agentic_multistep",
            ],
          },
          qualityRequirement: {
            type: "string",
            enum: ["must_stay_frontier", "good_enough", "cheapest_that_works"],
          },
          repeatedPrefixPct: { type: "number" },
          batchEligiblePct: { type: "number" },
          inferredFields: {
            type: "array",
            items: { type: "string" },
          },
          confidenceNote: { type: "string" },
        },
        required: [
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
          "inferredFields",
          "confidenceNote",
        ],
      },
    },
    warnings: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["workloads", "warnings"],
} as const;
