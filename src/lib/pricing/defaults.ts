import type { WorkloadLineInput } from "@/types";
import { getDefaultModelForProvider } from "@/lib/pricing/models";

export function createClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `wl-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `wl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createEmptyWorkloadLine(index = 1): WorkloadLineInput {
  const defaultModel = getDefaultModelForProvider("openai", "flagship");
  return {
    id: createClientId(),
    name: index === 1 ? "Primary LLM workload" : `Workload ${index}`,
    provider: defaultModel.provider,
    modelId: defaultModel.id,
    requestsPerMonth: 10000,
    avgInputTokens: 1000,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 0,
    batchEligiblePct: 0,
    wasAiInferred: false,
  };
}

/**
 * Sample realistic multi-line workload matching the PDF's cold-visitor example
 * so visitors can explore the analyzer in one click.
 */
export function createSampleWorkloadStack(): WorkloadLineInput[] {
  return [
    {
      id: createClientId(),
      name: "Customer support chatbot",
      provider: "openai",
      modelId: "openai:gpt-6.3-astra",
      requestsPerMonth: 40000,
      avgInputTokens: 1800,
      avgOutputTokens: 320,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 55,
      batchEligiblePct: 0,
      wasAiInferred: false,
    },
    {
      id: createClientId(),
      name: "Nightly ticket tagging job",
      provider: "anthropic",
      modelId: "anthropic:claude-opus-5-5",
      requestsPerMonth: 200000,
      avgInputTokens: 600,
      avgOutputTokens: 60,
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 40,
      batchEligiblePct: 100,
      wasAiInferred: false,
    },
  ];
}
