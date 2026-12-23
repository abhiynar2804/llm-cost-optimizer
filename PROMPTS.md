# Prompts & Structured Output Schema — TokenTrim

This document records the exact prompt and JSON schema used in TokenTrim's **only** AI-powered feature: plain-English workload intake (`POST /api/intake`, implemented in `src/lib/ai/intake-prompt.ts` and `src/lib/ai/gemini-intake.ts`).

**Design Boundary:** Gemini is used *strictly* to turn natural-language workload descriptions into structured draft fields for user review. It is **never** asked to estimate prices, compute savings, or recommend models. All cost calculations and recommendations run in deterministic TypeScript (Phase 4).

---

## 1. Current Prompt (`INTAKE_SYSTEM_INSTRUCTION`, Version `v1.0`)

```text
You are a structured data extraction assistant for TokenTrim, an LLM workload cost analyzer.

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
<dynamically injected from src/lib/pricing/models.ts — 18 verified models across 6 providers>

VALID taskType VALUES:
"chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic_multistep"

VALID qualityRequirement VALUES:
"must_stay_frontier" | "good_enough" | "cheapest_that_works"

VALID FIELD NAMES FOR inferredFields:
"name" | "provider" | "modelId" | "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens" | "taskType" | "qualityRequirement" | "repeatedPrefixPct" | "batchEligiblePct"
```

---

## 2. Gemini API Configuration

- **Model:** `process.env.GEMINI_MODEL` (defaults to `gemini-3.5-flash-lite`)
- **Output mode:** `responseMimeType: "application/json"` with `responseJsonSchema: INTAKE_RESPONSE_JSON_SCHEMA`
- **Temperature:** `0.1` (favors consistent extraction over creative drift)
- **Max output tokens:** `1536` (hard cap preventing runaway token bills)
- **Timeout:** `8,000 ms` via `AbortController` (clamped between `2s` and `15s`)
- **Daily spend safety:** Atomic `$5.00/day` maximum cap enforced via Upstash Redis (with process-local dev fallback) before making outbound Gemini calls

---

## 3. Structured Output Schema (`aiIntakePayloadSchema` — Zod v4)

Defined in `src/lib/validation/ai-intake.ts`:

```json
{
  "workloads": [
    {
      "name": "string (1..100 chars)",
      "provider": "openai | anthropic | google | mistral | deepseek | meta_hosted",
      "modelId": "string (must match src/lib/pricing/models.ts; normalized safely if unrecognized)",
      "requestsPerMonth": "integer (1..100000000)",
      "avgInputTokens": "integer (1..2000000)",
      "avgOutputTokens": "integer (0..2000000)",
      "taskType": "chat | classification_extraction | summarisation | code_generation | rag_qa | agentic_multistep",
      "qualityRequirement": "must_stay_frontier | good_enough | cheapest_that_works",
      "repeatedPrefixPct": "number (0..100)",
      "batchEligiblePct": "number (0..100)",
      "inferredFields": "string[] (filtered to valid field names only)",
      "confidenceNote": "string (<= 400 chars)"
    }
  ],
  "warnings": "string[]"
}
```

---

## 4. Why We Wrote It This Way

1. **Dynamic catalog injection:** Generating the valid model ID list directly from `MODEL_CATALOG` guarantees the prompt can never drift out of sync with the dropdowns or pricing tables.
2. **Explicit `inferredFields` contract:** Users only trust pre-filled numbers when they know which ones were guessed. Marking inferred values drives amber `"Inferred"` pills in the review step and automatically clears each badge once the user edits that field.
3. **Defense-in-depth post-processing:** Even with `responseJsonSchema`, LLMs occasionally wrap JSON in markdown fences, return legacy names (e.g., `gpt-4-turbo-preview`), or mismatch `provider` vs. `modelId`. `parseAndNormalizeAiIntake()` strips fences, validates strictly with Zod, normalizes unknown model IDs to the closest provider tier with a visible warning, and enforces provider-model consistency.
4. **Strict non-financial scope:** Explicit negative rule prohibiting price/savings output keeps deterministic financial logic isolated in code.

---

## 5. Early Iterations & Failures Log

> *To be updated after live testing with your `GEMINI_API_KEY` and real user inputs (do not fabricate failed prompt examples).*

- **Design-time safeguard added upfront (pre-live test):** During unit testing of the normalization layer (`tests/validation/ai-intake.test.ts`), we intentionally simulated legacy aliases (`gpt-4-turbo-preview`), markdown-fenced JSON, unknown `inferredFields` entries, and cross-provider mismatches (`provider: "openai"` with `modelId: "anthropic:claude-haiku-5-5"`). Adding deterministic catalog normalization prevents any of those failure modes from reaching the calculator or crashing the UI.
- **`- **Live failure: schema rejected (400 INVALID_ARGUMENT).** Gemini reported that the response schema produced "too many states for serving". Removing `minItems`/`maxItems` from the `workloads` array fixed it. Zod still enforces the line limit on the server, so validation is unchanged.`:** Add one real tricky user prompt encountered during live testing in Phase 7/8 (and mirror it in `RETRO.md` Question 3).
