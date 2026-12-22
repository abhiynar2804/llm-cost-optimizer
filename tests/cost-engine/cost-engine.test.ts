import { describe, expect, it } from "vitest";
import { MODEL_CATALOG } from "@/lib/pricing/models";
import { MODEL_PRICING_CATALOG } from "@/lib/pricing/catalog";
import { modelPricingSchema } from "@/lib/validation";
import {
  UnsupportedModelError,
  analyzeWorkloadLine,
  analyzeWorkloads,
  calculateBatchPricing,
  calculateCommittedCapacity,
  calculateDowngrade,
  calculateMonthlyBaseCost,
  calculatePromptCaching,
  calculateSmartRouting,
} from "@/lib/cost-engine";
import type { ModelPricing, WorkloadLineInput } from "@/types";

function makeWorkload(
  overrides: Partial<WorkloadLineInput> = {}
): WorkloadLineInput {
  return {
    id: "wl-test-1",
    name: "Test workload",
    provider: "openai",
    modelId: "openai:gpt-6.3-astra",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 0,
    batchEligiblePct: 0,
    ...overrides,
  };
}

/** Controlled miniature catalog for exact hand-calculated waterfall proofs. */
const SYNTHETIC_FLAGSHIP: ModelPricing = {
  id: "test:flagship",
  provider: "openai",
  providerDisplayName: "TestOpenAI",
  displayName: "Flagship",
  tier: "flagship",
  pricingStatus: "verified",
  inputPer1M: 10.0,
  outputPer1M: 20.0,
  cacheReadPer1M: 1.0,
  cacheWritePer1M: 12.5,
  minCachePrefixTokens: 64,
  longContextTier: null,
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
  sourceUrl: "https://example.com/pricing",
  benchmarkSourceUrl: "https://example.com/bench",
  lastVerified: "2026-12-21",
  pricingNotes: "",
  cacheNotes: "",
  batchNotes: "",
};

const SYNTHETIC_MID: ModelPricing = {
  ...SYNTHETIC_FLAGSHIP,
  id: "test:mid",
  displayName: "Mid",
  tier: "mid",
  inputPer1M: 4.0,
  outputPer1M: 10.0,
  cacheReadPer1M: 0.4,
  cacheWritePer1M: 5.0,
  taskQualityTier: {
    chat: 2,
    classification_extraction: 3,
    summarisation: 2,
    code_generation: 2,
    rag_qa: 2,
    agentic_multistep: 2,
  },
};

const SYNTHETIC_SMALL: ModelPricing = {
  ...SYNTHETIC_FLAGSHIP,
  id: "test:small",
  displayName: "Small",
  tier: "small",
  inputPer1M: 1.0,
  outputPer1M: 2.0,
  cacheReadPer1M: 0.1,
  cacheWritePer1M: 1.25,
  batchStacksWithCaching: true,
  taskQualityTier: {
    chat: 1,
    classification_extraction: 2,
    summarisation: 1,
    code_generation: 1,
    rag_qa: 1,
    agentic_multistep: 1,
  },
};

const SYNTHETIC_CATALOG = [SYNTHETIC_FLAGSHIP, SYNTHETIC_MID, SYNTHETIC_SMALL];

describe("Pricing catalog integrity", () => {
  it("matches MODEL_CATALOG IDs 1-to-1 and passes Zod schema validation", () => {
    const catalogIds = MODEL_CATALOG.map((m) => m.id).sort();
    const pricingIds = MODEL_PRICING_CATALOG.map((m) => m.id).sort();
    expect(pricingIds).toEqual(catalogIds);

    for (const model of MODEL_PRICING_CATALOG) {
      const parsed = modelPricingSchema.safeParse(model);
      expect(parsed.success, `Schema failed for ${model.id}`).toBe(true);
    }
  });
});

describe("Current monthly cost (hand-calculated)", () => {
  it("calculates basic input/output per-million-token spend exactly", () => {
    // 100,000 req * 1,000 in = 100M input tokens @ $8.00/1M = $800.00
    // 100,000 req * 500 out  =  50M output tokens @ $40.00/1M = $2,000.00
    // Total = $2,800.00
    const astra = MODEL_PRICING_CATALOG.find(
      (m) => m.id === "openai:gpt-6.3-astra"
    )!;
    const result = calculateMonthlyBaseCost(astra, {
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
    });

    expect(result.inputCostUsd).toBeCloseTo(800, 6);
    expect(result.outputCostUsd).toBeCloseTo(2000, 6);
    expect(result.totalUsd).toBeCloseTo(2800, 6);
    expect(result.effectiveRates.usedLongContextTier).toBe(false);
  });

  it("applies long-context tier automatically when avgInputTokens exceeds threshold", () => {
    // Claude Haiku 5.5 > 100K input tokens switches from $0.10/$0.50 to $0.50/$2.50
    // 1,000 req * 150,000 in = 150M @ $0.50 = $75.00
    // 1,000 req *   1,000 out =  1M @ $2.50 =  $2.50
    // Total = $77.50
    const haiku = MODEL_PRICING_CATALOG.find(
      (m) => m.id === "anthropic:claude-haiku-5-5"
    )!;
    const result = calculateMonthlyBaseCost(haiku, {
      requestsPerMonth: 1_000,
      avgInputTokens: 150_000,
      avgOutputTokens: 1_000,
    });

    expect(result.effectiveRates.usedLongContextTier).toBe(true);
    expect(result.inputCostUsd).toBeCloseTo(75.0, 6);
    expect(result.outputCostUsd).toBeCloseTo(2.5, 6);
    expect(result.totalUsd).toBeCloseTo(77.5, 6);
  });
});

describe("Quality-aware model downgrade", () => {
  it("picks cheapest qualifying model and blocks ineligible small models", () => {
    // 1M requests * 1,000 in = 1,000M in; 1,000 out = 1,000M out
    // Flagship: 1000*10 + 1000*20 = $30,000
    // Mid (tier 2): 1000*4 + 1000*10 = $14,000
    // Small (tier 1): $3,000 (NOT eligible for "good_enough" chat!)
    const downgrade = calculateDowngrade(
      SYNTHETIC_FLAGSHIP,
      {
        requestsPerMonth: 1_000_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 1_000,
      },
      "chat",
      "good_enough",
      SYNTHETIC_CATALOG
    );

    expect(downgrade.selectedModel.id).toBe("test:mid");
    expect(downgrade.spendBeforeUsd).toBeCloseTo(30_000, 6);
    expect(downgrade.spendAfterUsd).toBeCloseTo(14_000, 6);
    expect(downgrade.savingsUsd).toBeCloseTo(16_000, 6);
  });
});

describe("Weighted smart routing", () => {
  it("routes only the assumed easy split (never 100%) and skips must_stay_frontier", () => {
    // chat split = 35% easy → Small; 65% kept → Mid
    // 1,000,000 req * 1,000 in + 1,000 out = 1,000M in & 1,000M out
    // Mid full = 1000*4 + 1000*10 = $14,000
    // Small full = 1000*1 + 1000*2 = $3,000
    // Weighted = 0.65 * 14,000 + 0.35 * 3,000 = 9,100 + 1,050 = $10,150
    // Savings = 14,000 - 10,150 = $3,850
    const usage = {
      requestsPerMonth: 1_000_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 1_000,
    };

    const routed = calculateSmartRouting(
      SYNTHETIC_MID,
      usage,
      "chat",
      "good_enough",
      SYNTHETIC_CATALOG
    );
    expect(routed.routingSplitPct).toBe(35);
    expect(routed.spendAfterUsd).toBeCloseTo(10_150, 6);
    expect(routed.savingsUsd).toBeCloseTo(3_850, 6);

    const frontier = calculateSmartRouting(
      SYNTHETIC_FLAGSHIP,
      usage,
      "chat",
      "must_stay_frontier",
      SYNTHETIC_CATALOG
    );
    expect(frontier.applied).toBe(false);
    expect(frontier.routingSplitPct).toBe(0);
    expect(frontier.savingsUsd).toBe(0);
  });
});

describe("Prompt caching (with write/miss amortization)", () => {
  it("accounts for 80% cache hits and 20% cache writes accurately", () => {
    // 100,000 req * 10,000 in = 1,000M input tokens; repeatedPrefixPct = 50% → 500M prefix tokens
    // Mid: input=$4.00, read=$0.40, write=$5.00
    // Effective prefix rate = 0.80 * 0.40 + 0.20 * 5.00 = 0.32 + 1.00 = $1.32/1M
    // Savings per 1M = $4.00 - $1.32 = $2.68/1M
    // Savings = 500M * $2.68/1M = $1,340.00
    const buckets = [
      {
        model: SYNTHETIC_MID,
        shareFraction: 1,
        requests: 100_000,
        inputCostUsd: 4_000,
        outputCostUsd: 1_000,
        baseCostUsd: 5_000,
      },
    ];

    const result = calculatePromptCaching(
      buckets,
      {
        requestsPerMonth: 100_000,
        avgInputTokens: 10_000,
        avgOutputTokens: 100,
      },
      50
    );

    expect(result.eligibleSpendUsd).toBeCloseTo(2_000, 6);
    expect(result.savingsUsd).toBeCloseTo(1_340, 6);
    expect(result.spendAfterUsd).toBeCloseTo(3_660, 6);
  });

  it("returns $0 caching savings when write fee exceeds read savings (negative ROI)", () => {
    // With 0% hit rate (100% writes at $5.00 vs $4.00 input), caching loses money → must skip!
    const buckets = [
      {
        model: SYNTHETIC_MID,
        shareFraction: 1,
        requests: 100_000,
        inputCostUsd: 4_000,
        outputCostUsd: 1_000,
        baseCostUsd: 5_000,
      },
    ];

    const result = calculatePromptCaching(
      buckets,
      {
        requestsPerMonth: 100_000,
        avgInputTokens: 10_000,
        avgOutputTokens: 100,
      },
      50,
      0
    );

    expect(result.applied).toBe(false);
    expect(result.savingsUsd).toBe(0);
    expect(result.spendAfterUsd).toBeCloseTo(5_000, 6);
  });
});

describe("Batch eligibility & stacking rules", () => {
  it("excludes cached prefix tokens on non-stacking providers and stacks on Anthropic-style providers", () => {
    // Non-stacking bucket: uncachedInput=$2,000, output=$1,000, postCachePrefix=$660 → total=$3,660
    // Batch eligible = 40%, discount = 50%
    // Non-stacking eligible spend = 0.40 * (2,000 + 1,000) = $1,200 → savings = $600
    const nonStacking = calculateBatchPricing(
      [
        {
          model: SYNTHETIC_MID,
          shareFraction: 1,
          requests: 100_000,
          inputCostUsd: 4_000,
          outputCostUsd: 1_000,
          baseCostUsd: 5_000,
          cachedSavingsUsd: 1_340,
          postCachePrefixInputCostUsd: 660,
          uncachedInputCostUsd: 2_000,
          costAfterCachingUsd: 3_660,
          cachingApplied: true,
        },
      ],
      40
    );
    expect(nonStacking.eligibleSpendUsd).toBeCloseTo(1_200, 6);
    expect(nonStacking.savingsUsd).toBeCloseTo(600, 6);
    expect(nonStacking.spendAfterUsd).toBeCloseTo(3_060, 6);

    // Stacking bucket (batchStacksWithCaching = true):
    // Eligible spend = 0.40 * 3,660 = $1,464 → savings = $732
    const stacking = calculateBatchPricing(
      [
        {
          model: SYNTHETIC_SMALL,
          shareFraction: 1,
          requests: 100_000,
          inputCostUsd: 4_000,
          outputCostUsd: 1_000,
          baseCostUsd: 5_000,
          cachedSavingsUsd: 1_340,
          postCachePrefixInputCostUsd: 660,
          uncachedInputCostUsd: 2_000,
          costAfterCachingUsd: 3_660,
          cachingApplied: true,
        },
      ],
      40
    );
    expect(stacking.eligibleSpendUsd).toBeCloseTo(1_464, 6);
    expect(stacking.savingsUsd).toBeCloseTo(732, 6);
    expect(stacking.spendAfterUsd).toBeCloseTo(2_928, 6);
  });
});

describe("Meterline committed capacity (hypothetical 20% offer)", () => {
  it("applies flat 20% strictly to remaining list-price spend and marks it hypothetical", () => {
    const res = calculateCommittedCapacity(1_000);
    expect(res.savingsUsd).toBeCloseTo(200, 6);
    expect(res.spendAfterUsd).toBeCloseTo(800, 6);
    expect(res.trace.isHypothetical).toBe(true);
    expect(res.trace.order).toBe(5);
  });
});

describe("Complete waterfall — zero double-counting proof", () => {
  it("reconciles every single dollar from baseline through all 5 sequential levers", () => {
    // 100,000 req, 10,000 in (1,000M in), 1,000 out (100M out), chat, good_enough, 50% prefix, 50% batch
    //
    // Step 0 Baseline (Flagship: $10 in / $20 out):
    //   1000*10 + 100*20 = $10,000 + $2,000 = $12,000.00
    //
    // Step 1 Downgrade (Flagship → Mid: $4 in / $10 out):
    //   Mid base = 1000*4 + 100*10 = $4,000 + $1,000 = $5,000.00
    //   Downgrade savings = $7,000.00
    //
    // Step 2 Smart Routing (chat 35% → Small: $1 in / $2 out; 65% Mid):
    //   Mid bucket (65%):   in = $2,600.00, out = $650.00, total = $3,250.00
    //   Small bucket (35%): in =   $350.00, out =  $70.00, total =   $420.00
    //   Post-routing = $3,670.00 → Routing savings = $1,330.00
    //
    // Step 3 Prompt Caching (50% prefix, 80% hit / 20% write):
    //   Mid effective prefix rate: 0.8*0.4 + 0.2*5 = $1.32/1M → delta = $2.68/1M
    //     Mid prefix tokens = 65% * 500M = 325M → savings = 325 * 2.68 = $871.00
    //     Mid post-cache = $3,250 - $871 = $2,379.00 (uncached in=$1,300, out=$650)
    //   Small effective prefix rate: 0.8*0.1 + 0.2*1.25 = $0.33/1M → delta = $0.67/1M
    //     Small prefix tokens = 35% * 500M = 175M → savings = 175 * 0.67 = $117.25
    //     Small post-cache = $420 - $117.25 = $302.75
    //   Total caching savings = $988.25 → Post-caching = $2,681.75
    //
    // Step 4 Batch Pricing (50% eligible, 50% discount):
    //   Mid (NON-stacking): 50% * ($1,300 uncached + $650 out) * 50% = $487.50
    //   Small (STACKING):   50% * $302.75 * 50% = $75.6875
    //   Total batch savings = $563.1875 → round = $563.19
    //   List optimized = $2,681.75 - $563.1875 = $2,118.5625 → round = $2,118.56
    //
    // Step 5 Meterline 20% (hypothetical):
    //   20% * $2,118.5625 = $423.7125 → round = $423.71
    //   Final with Meterline = $1,694.85
    const result = analyzeWorkloadLine(
      makeWorkload({
        id: "wl-waterfall",
        modelId: "test:flagship",
        requestsPerMonth: 100_000,
        avgInputTokens: 10_000,
        avgOutputTokens: 1_000,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 50,
        batchEligiblePct: 50,
      }),
      SYNTHETIC_CATALOG
    );

    expect(result.currentMonthlyUsd).toBe(12_000);
    expect(result.levers.downgradeUsd).toBe(7_000);
    expect(result.levers.routingUsd).toBe(1_330);
    expect(result.levers.cachingUsd).toBe(988.25);
    expect(result.levers.batchUsd).toBe(563.19);
    expect(result.levers.totalListSavingsUsd).toBe(9_881.44);
    expect(result.optimizedMonthlyUsd).toBe(2_118.56);
    expect(result.levers.committedCapacityUsd).toBe(423.71);
    expect(result.finalWithMeterlineMonthlyUsd).toBe(1_694.85);

    // Proof that standalone naive sum would exceed reality & our waterfall NEVER double-counts
    const sumOfLevers =
      result.levers.downgradeUsd +
      result.levers.routingUsd +
      result.levers.cachingUsd +
      result.levers.batchUsd;
    expect(sumOfLevers).toBeCloseTo(
      result.currentMonthlyUsd - result.optimizedMonthlyUsd,
      2
    );
    expect(result.annualSavingsUsd).toBeCloseTo(
      result.monthlySavingsUsd * 12,
      2
    );
    // Verify monotonic non-increasing trace across all 5 steps
    for (let i = 1; i < result.leverTraces.length; i++) {
      expect(result.leverTraces[i]!.spendBeforeUsd).toBeCloseTo(
        result.leverTraces[i - 1]!.spendAfterUsd,
        2
      );
      expect(result.leverTraces[i]!.spendAfterUsd).toBeLessThanOrEqual(
        result.leverTraces[i]!.spendBeforeUsd
      );
    }
  });
});

describe("Multiple workloads & unsupported provider features", () => {
  it("aggregates multiple workload lines cleanly and respects DeepSeek/Together AI limitations", () => {
    const result = analyzeWorkloads([
      makeWorkload({
        id: "wl-ds",
        name: "DeepSeek batch job (no Batch API)",
        provider: "deepseek",
        modelId: "deepseek:deepseek-v4-pro",
        requestsPerMonth: 50_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 200,
        taskType: "agentic_multistep",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 0,
        batchEligiblePct: 100,
      }),
      makeWorkload({
        id: "wl-llama",
        name: "Together Llama (no verified cache/batch)",
        provider: "meta_hosted",
        modelId: "meta_hosted:Meta-Llama-3.1-8B-Instruct-Turbo",
        requestsPerMonth: 100_000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
        taskType: "chat",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 60,
        batchEligiblePct: 100,
      }),
    ]);

    expect(result.lines).toHaveLength(2);
    // DeepSeek v4-pro is tier 2 on agentic_multistep → switches to cheapest tier 3 flagship;
    // Let's also verify directly that DeepSeek batch discount is 0 when evaluated alone.
    const dsModel = MODEL_PRICING_CATALOG.find(
      (m) => m.id === "deepseek:deepseek-v4-pro"
    )!;
    const dsBatch = calculateBatchPricing(
      [
        {
          model: dsModel,
          shareFraction: 1,
          requests: 50_000,
          inputCostUsd: 66,
          outputCostUsd: 39.6,
          baseCostUsd: 105.6,
          cachedSavingsUsd: 0,
          postCachePrefixInputCostUsd: 0,
          uncachedInputCostUsd: 66,
          costAfterCachingUsd: 105.6,
          cachingApplied: false,
        },
      ],
      100
    );
    expect(dsBatch.savingsUsd).toBe(0);
    expect(dsBatch.applied).toBe(false);

    // Llama 3.1 8B Turbo line has null cache & batch → must report $0 for both when evaluated on itself
    const llamaLine = result.lines[1]!;
    if (llamaLine.recommendedModelId === "meta_hosted:Meta-Llama-3.1-8B-Instruct-Turbo") {
      expect(llamaLine.levers.cachingUsd).toBe(0);
      expect(llamaLine.levers.batchUsd).toBe(0);
    }

    // Top alternatives capped at 3 per line
    expect(result.lines[0]!.topAlternatives.length).toBeLessThanOrEqual(3);
    expect(result.lines[1]!.topAlternatives.length).toBeLessThanOrEqual(3);

    // Totals match sum of lines
    expect(result.currentMonthlyUsd).toBeCloseTo(
      result.lines[0]!.currentMonthlyUsd + result.lines[1]!.currentMonthlyUsd,
      2
    );
    expect(result.pricingVersion).toBe("2026-12-21");
    expect(result.pricingMeta.sources.length).toBeGreaterThanOrEqual(2);
  });
});

describe("Error handling & zero edge cases", () => {
  it("throws UnsupportedModelError for unknown or retired model IDs", () => {
    expect(() =>
      analyzeWorkloadLine(
        makeWorkload({ modelId: "google:gemini-3-pro-preview" })
      )
    ).toThrow(UnsupportedModelError);
  });

  it("disables caching when prefix tokens fall below provider minimum or threshold is null", () => {
    const luna = MODEL_PRICING_CATALOG.find(
      (m) => m.id === "openai:gpt-6-luna"
    )!;
    // 40% of 600 tokens = 240 prefix tokens/req (< 1,024 minimum on OpenAI)
    const belowMin = calculatePromptCaching(
      [
        {
          model: luna,
          shareFraction: 1,
          requests: 200_000,
          inputCostUsd: 12,
          outputCostUsd: 6,
          baseCostUsd: 18,
        },
      ],
      { requestsPerMonth: 200_000, avgInputTokens: 600, avgOutputTokens: 60 },
      40
    );
    expect(belowMin.applied).toBe(false);
    expect(belowMin.savingsUsd).toBe(0);
    expect(belowMin.trace.limitations.join(" ")).toContain("240 < 1024");

    // Null threshold disables caching conservatively even when prefix is large
    const noThresholdModel: ModelPricing = {
      ...SYNTHETIC_MID,
      minCachePrefixTokens: null,
    };
    const noThreshold = calculatePromptCaching(
      [
        {
          model: noThresholdModel,
          shareFraction: 1,
          requests: 100_000,
          inputCostUsd: 4_000,
          outputCostUsd: 1_000,
          baseCostUsd: 5_000,
        },
      ],
      { requestsPerMonth: 100_000, avgInputTokens: 10_000, avgOutputTokens: 100 },
      50
    );
    expect(noThreshold.applied).toBe(false);
    expect(noThreshold.savingsUsd).toBe(0);
  });

  it("ranks tied base-cost models by complete supported post-cache/post-batch cost (Haiku 5.5 vs GPT-6 Luna)", () => {
    // 200,000 req, 3,000 in, 200 out, 50% prefix (1,500 tokens >= 1,024 min), 100% batch
    // Base cost for BOTH openai:gpt-6-luna and anthropic:claude-haiku-5-5:
    //   600M in × $0.10 = $60.00; 40M out × $0.50 = $20.00; total = $80.00
    // Caching (300M prefix, 80% hit @ $0.01 + 20% write @ $0.125 = $0.033/1M → save $0.067/1M):
    //   BOTH save 300M × $0.067 = $20.10 → post-cache = $59.90
    // Batch (100% eligible, 50% off):
    //   OpenAI (NON-stacking): 50% × ($30.00 uncached in + $20.00 out) = $25.00 → final $34.90
    //   Anthropic (STACKING):  50% × $59.90 = $29.95 → final $29.95 (WINNER!)
    const line = analyzeWorkloadLine(
      makeWorkload({
        id: "wl-haiku-vs-luna",
        name: "Cache+Batch Tie Test",
        provider: "anthropic",
        modelId: "anthropic:claude-opus-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 200,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 50,
        batchEligiblePct: 100,
      })
    );

    expect(line.recommendedModelId).toBe("anthropic:claude-haiku-5-5");
    expect(line.topAlternatives[0]?.modelId).toBe("anthropic:claude-haiku-5-5");
    expect(line.topAlternatives[0]?.isRecommended).toBe(true);
    expect(line.optimizedMonthlyUsd).toBe(29.95);
    expect(line.topAlternatives[0]?.estimatedMonthlyUsd).toBe(29.95);
    expect(line.topAlternatives[1]?.modelId).toBe("openai:gpt-6-luna");
    expect(line.topAlternatives[1]?.estimatedMonthlyUsd).toBe(34.9);
  });

  it("handles zero requests and zero cache/batch percentages cleanly without NaN", () => {
    const result = analyzeWorkloads([
      makeWorkload({
        requestsPerMonth: 0,
        avgInputTokens: 0,
        avgOutputTokens: 0,
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      }),
    ]);

    expect(result.currentMonthlyUsd).toBe(0);
    expect(result.optimizedMonthlyUsd).toBe(0);
    expect(result.monthlySavingsUsd).toBe(0);
    expect(result.savingsPct).toBe(0);
    expect(result.isEfficient).toBe(true);
    expect(result.qualifiesForMeterlineCall).toBe(false);
    expect(Number.isNaN(result.annualSavingsUsd)).toBe(false);
  });
});
