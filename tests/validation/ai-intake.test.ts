import { beforeEach, describe, expect, it } from "vitest";
import { parseAndNormalizeAiIntake } from "@/lib/validation/ai-intake";
import { intakeRequestSchema } from "@/lib/validation";
import {
  __resetInMemoryGuardsForTests,
  checkIntakeRateLimit,
  getDailySpendCapMicroUsd,
  reserveDailyAiSpend,
} from "@/lib/rate-limit/guards";
import { MODEL_CATALOG, PROVIDER_CATALOG } from "@/lib/pricing/models";

describe("Model catalog completeness", () => {
  it("contains at least 6 providers with flagship, mid, and small models each", () => {
    expect(PROVIDER_CATALOG.length).toBeGreaterThanOrEqual(6);
    for (const provider of PROVIDER_CATALOG) {
      const tiers = new Set(
        MODEL_CATALOG.filter((m) => m.provider === provider.id).map((m) => m.tier)
      );
      expect(tiers.has("flagship")).toBe(true);
      expect(tiers.has("mid")).toBe(true);
      expect(tiers.has("small")).toBe(true);
    }
  });
});

describe("AI intake request validation", () => {
  it("rejects empty, too-short, and over-limit descriptions", () => {
    expect(intakeRequestSchema.safeParse({ description: "" }).success).toBe(false);
    expect(intakeRequestSchema.safeParse({ description: "too short" }).success).toBe(false);
    expect(
      intakeRequestSchema.safeParse({ description: "a".repeat(2001) }).success
    ).toBe(false);
    expect(
      intakeRequestSchema.safeParse({
        description: "We run 40k support chats a month on OpenAI flagship models.",
      }).success
    ).toBe(true);
  });
});

describe("AI intake JSON output validation & normalization", () => {
  it("accepts a valid multi-line structured JSON payload and preserves inferredFields", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          name: "Support bot",
          provider: "openai",
          modelId: "openai:gpt-6.3-astra",
          requestsPerMonth: 40000,
          avgInputTokens: 1500,
          avgOutputTokens: 300,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 50,
          batchEligiblePct: 0,
          inferredFields: ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct"],
          confidenceNote: "Estimated token counts and prefix share from 'support bot' and 'long system prompt'.",
        },
        {
          name: "Nightly ticket tagging",
          provider: "anthropic",
          modelId: "anthropic:claude-haiku-5-5",
          requestsPerMonth: 200000,
          avgInputTokens: 600,
          avgOutputTokens: 50,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixPct: 30,
          batchEligiblePct: 100,
          inferredFields: ["provider", "modelId", "avgInputTokens"],
          confidenceNote: "Assumed batch-eligible because it runs nightly.",
        },
      ],
      warnings: [],
    });

    const result = parseAndNormalizeAiIntake(raw);
    expect(result.workloads).toHaveLength(2);
    expect(result.warnings).toHaveLength(0);
    expect(result.workloads[0]?.wasAiInferred).toBe(true);
    expect(result.workloads[0]?.inferredFields).toEqual([
      "avgInputTokens",
      "avgOutputTokens",
      "repeatedPrefixPct",
    ]);
    expect(result.workloads[1]?.batchEligiblePct).toBe(100);
  });

  it("strips accidental markdown code fences around valid JSON", () => {
    const raw = `\`\`\`json
{
  "workloads": [
    {
      "name": "RAG Q&A",
      "provider": "google",
      "modelId": "google:gemini-3.8-flash",
      "requestsPerMonth": 15000,
      "avgInputTokens": 3000,
      "avgOutputTokens": 250,
      "taskType": "rag_qa",
      "qualityRequirement": "good_enough",
      "repeatedPrefixPct": 40,
      "batchEligiblePct": 0,
      "inferredFields": ["avgInputTokens"],
      "confidenceNote": "Estimated RAG context size."
    }
  ],
  "warnings": []
}
\`\`\``;

    const result = parseAndNormalizeAiIntake(raw);
    expect(result.workloads[0]?.modelId).toBe("google:gemini-3.8-flash");
  });

  it("rejects malformed JSON and schema-invalid payloads", () => {
    expect(() => parseAndNormalizeAiIntake("not valid json {")).toThrow(
      /not valid JSON/i
    );

    const badTask = JSON.stringify({
      workloads: [
        {
          name: "Bad line",
          provider: "openai",
          modelId: "openai:gpt-6.3-astra",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "magic_unsupported_task",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 0,
          batchEligiblePct: 0,
          inferredFields: [],
          confidenceNote: "",
        },
      ],
      warnings: [],
    });
    expect(() => parseAndNormalizeAiIntake(badTask)).toThrow(
      /schema validation/i
    );

    const outOfRangePct = JSON.stringify({
      workloads: [
        {
          name: "Bad pct",
          provider: "openai",
          modelId: "openai:gpt-6.3-astra",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 150,
          batchEligiblePct: 0,
          inferredFields: [],
          confidenceNote: "",
        },
      ],
      warnings: [],
    });
    expect(() => parseAndNormalizeAiIntake(outOfRangePct)).toThrow(
      /schema validation/i
    );
  });

  it("normalizes unrecognized/legacy model IDs safely and flags them as inferred", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          name: "Legacy GPT bot",
          provider: "openai",
          modelId: "gpt-4-turbo-preview",
          requestsPerMonth: 50000,
          avgInputTokens: 1200,
          avgOutputTokens: 250,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 20,
          batchEligiblePct: 0,
          inferredFields: [],
          confidenceNote: "Legacy alias returned by LLM.",
        },
      ],
      warnings: [],
    });

    const result = parseAndNormalizeAiIntake(raw);
    expect(result.workloads[0]?.modelId).toBe("openai:gpt-6.3-astra");
    expect(result.workloads[0]?.inferredFields).toContain("modelId");
    expect(result.warnings.length).toBe(1);
    expect(result.warnings[0]).toContain("gpt-4-turbo-preview");
  });

  it("drops unknown field names from inferredFields and fixes mismatched provider", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          name: "Cross-provider mismatch",
          provider: "openai",
          modelId: "anthropic:claude-haiku-5-5",
          requestsPerMonth: 10000,
          avgInputTokens: 400,
          avgOutputTokens: 80,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixPct: 0,
          batchEligiblePct: 50,
          inferredFields: ["avgInputTokens", "inventedFieldName"],
          confidenceNote: "Test.",
        },
      ],
      warnings: [],
    });

    const result = parseAndNormalizeAiIntake(raw);
    expect(result.workloads[0]?.provider).toBe("anthropic");
    expect(result.workloads[0]?.inferredFields).toContain("provider");
    expect(result.workloads[0]?.inferredFields).toContain("avgInputTokens");
    expect(result.workloads[0]?.inferredFields).not.toContain("inventedFieldName");
  });
});

describe("Abuse protection: $5/day spend cap & rate limiting", () => {
  beforeEach(() => {
    __resetInMemoryGuardsForTests();
  });

  it("strictly clamps DAILY_AI_SPEND_CAP_USD to a maximum of $5.00", () => {
    expect(getDailySpendCapMicroUsd(undefined)).toBe(5_000_000);
    expect(getDailySpendCapMicroUsd("100.00")).toBe(5_000_000);
    expect(getDailySpendCapMicroUsd("2.50")).toBe(2_500_000);
    expect(getDailySpendCapMicroUsd("not-a-number")).toBe(5_000_000);
  });

  it("blocks AI spend reservations once the daily cap is reached", async () => {
    const cap = 30_000; // $0.03 test cap
    const first = await reserveDailyAiSpend(15_000, cap);
    const second = await reserveDailyAiSpend(15_000, cap);
    const third = await reserveDailyAiSpend(15_000, cap);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
  });

  it("rate limits excessive requests from the same IP", async () => {
    for (let i = 0; i < 10; i++) {
      const check = await checkIntakeRateLimit("203.0.113.10");
      expect(check.allowed).toBe(true);
    }
    const blocked = await checkIntakeRateLimit("203.0.113.10");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Different IP stays unaffected
    const otherIp = await checkIntakeRateLimit("203.0.113.11");
    expect(otherIp.allowed).toBe(true);
  });
});
