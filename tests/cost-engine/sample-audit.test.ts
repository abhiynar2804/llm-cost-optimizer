import { describe, expect, it } from "vitest";
import { analyzeWorkloads } from "@/lib/cost-engine";
import type { WorkloadLineInput } from "@/types";

/**
 * Reproducible regression fixture for the exact 2-workload sample used in the
 * Phase 4 POST /api/analyze smoke test.
 *
 * Every expected figure below was independently hand-calculated from official
 * catalog rates verified on 2026-12-21:
 *
 * WL1 — Support Bot (openai:gpt-6.3-astra → mistral:mistral-small-latest + 35% Ministral 8B)
 *   Baseline:  72M in × $8.00 + 12.8M out × $40.00 = $576.00 + $512.00 = $1,088.00
 *   Downgrade: 72M in × $0.15 + 12.8M out × $0.60  = $10.80  + $7.68   = $18.48   (raw save $1,069.52; reconciled $1,069.51)
 *   Routing:   65% Small ($12.0120) + 35% Ministral 8B ($4.4520)       = $16.4640 (save $2.0160 → $2.02)
 *   Caching:   39.6M prefix (55%) × ($0.15 - (0.8×$0.015 + 0.2×$0.15)) = 39.6M × $0.108 = $4.2768 → $4.28
 *   Post-cache: $16.4640 - $4.2768 = $12.1872 → $12.19
 *   Batch:     0% eligible → $0.00
 *   Meterline: 20% × $12.1872 = $2.43744 → $2.44 (final $9.74976 → $9.75)
 *
 * WL2 — Nightly Tagging (anthropic:claude-opus-5-5 → openai:gpt-6-luna)
 *   Baseline:  120M in × $4.00 + 12M out × $20.00 = $480.00 + $240.00 = $720.00
 *   Downgrade: 120M in × $0.10 + 12M out × $0.50  = $12.00  + $6.00   = $18.00   (save $702.00)
 *   Routing:   already small tier → $0.00
 *   Caching:   48M prefix (40%) × ($0.10 - (0.8×$0.01 + 0.2×$0.125)) = 48M × $0.067 = $3.2160 → $3.22
 *   Post-cache: $18.00 - $3.2160 = $14.7840 → $14.78
 *   Batch:     100% eligible, NON-stacking on OpenAI → ($7.20 uncached in + $6.00 out) × 50% = $6.60
 *   Post-batch: $14.7840 - $6.60 = $8.1840 → $8.18
 *   Meterline: 20% × $8.1840 = $1.6368 → $1.64 (final $6.5472 → $6.55)
 *
 * Note on tie-breaking & minimum prefix length:
 * - Both openai:gpt-6-luna and anthropic:claude-haiku-5-5 tie at $18.00 base on WL2;
 *   Step 1 picks GPT-6 Luna due to catalog ordering, while topAlternatives correctly
 *   shows Haiku 5.5 cheaper post-batch ($7.39 vs $8.18) because Anthropic stacks batch+cache.
 * - WL2's repeated prefix is 240 tokens/req (40% of 600), which is BELOW real-world
 *   minimum cacheable prefix thresholds on OpenAI/Anthropic (documented as a known limitation).
 */
const PHASE4_SMOKE_TEST_SAMPLE: WorkloadLineInput[] = [
  {
    id: "wl-1",
    name: "Support Bot",
    provider: "openai",
    modelId: "openai:gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 1_800,
    avgOutputTokens: 320,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 55,
    batchEligiblePct: 0,
  },
  {
    id: "wl-2",
    name: "Nightly Tagging",
    provider: "anthropic",
    modelId: "anthropic:claude-opus-5-5",
    requestsPerMonth: 200_000,
    avgInputTokens: 600,
    avgOutputTokens: 60,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 40,
    batchEligiblePct: 100,
  },
];

describe("Phase 4 smoke-test sample regression audit", () => {
  it("reproduces exact hand-calculated results for both workloads and combined totals", () => {
    const result = analyzeWorkloads(PHASE4_SMOKE_TEST_SAMPLE);

    // Combined totals
    expect(result.pricingVersion).toBe("2026-12-21");
    expect(result.currentMonthlyUsd).toBe(1_808.0);
    expect(result.optimizedMonthlyUsd).toBe(20.37);
    expect(result.monthlySavingsUsd).toBe(1_787.63);
    expect(result.annualSavingsUsd).toBe(21_451.56);
    expect(result.leverTotals.downgradeUsd).toBe(1_771.51);
    expect(result.leverTotals.routingUsd).toBe(2.02);
    expect(result.leverTotals.cachingUsd).toBe(7.5);
    expect(result.leverTotals.batchUsd).toBe(6.6);
    expect(result.committedCapacitySavingsUsd).toBe(4.08);
    expect(result.finalWithMeterlineMonthlyUsd).toBe(16.3);
    expect(result.qualifiesForMeterlineCall).toBe(true);
    expect(result.isEfficient).toBe(false);

    // Zero double-counting reconciliation check
    expect(
      result.leverTotals.downgradeUsd +
        result.leverTotals.routingUsd +
        result.leverTotals.cachingUsd +
        result.leverTotals.batchUsd
    ).toBeCloseTo(result.currentMonthlyUsd - result.optimizedMonthlyUsd, 2);

    // Line 1: Support Bot
    const wl1 = result.lines[0]!;
    expect(wl1.currentModelId).toBe("openai:gpt-6.3-astra");
    expect(wl1.recommendedModelId).toBe("mistral:mistral-small-latest");
    expect(wl1.routingTargetModelId).toBe("mistral:ministral-8b-latest");
    expect(wl1.routingSplitPct).toBe(35);
    expect(wl1.currentMonthlyUsd).toBe(1_088.0);
    expect(wl1.levers.downgradeUsd).toBe(1_069.51);
    expect(wl1.levers.routingUsd).toBe(2.02);
    expect(wl1.levers.cachingUsd).toBe(4.28);
    expect(wl1.levers.batchUsd).toBe(0);
    expect(wl1.optimizedMonthlyUsd).toBe(12.19);
    expect(wl1.levers.committedCapacityUsd).toBe(2.44);
    expect(wl1.finalWithMeterlineMonthlyUsd).toBe(9.75);

    // Line 2: Nightly Tagging
    const wl2 = result.lines[1]!;
    expect(wl2.currentModelId).toBe("anthropic:claude-opus-5-5");
    expect(wl2.recommendedModelId).toBe("openai:gpt-6-luna");
    expect(wl2.routingTargetModelId).toBeNull();
    expect(wl2.routingSplitPct).toBe(0);
    expect(wl2.currentMonthlyUsd).toBe(720.0);
    expect(wl2.levers.downgradeUsd).toBe(702.0);
    expect(wl2.levers.routingUsd).toBe(0);
    expect(wl2.levers.cachingUsd).toBe(3.22);
    expect(wl2.levers.batchUsd).toBe(6.6);
    expect(wl2.optimizedMonthlyUsd).toBe(8.18);
    expect(wl2.levers.committedCapacityUsd).toBe(1.64);
    expect(wl2.finalWithMeterlineMonthlyUsd).toBe(6.55);

    // WL2 topAlternatives reveals Anthropic Haiku 5.5 is cheapest post-batch/cache ($7.39 vs $8.18)
    expect(wl2.topAlternatives[0]?.modelId).toBe("anthropic:claude-haiku-5-5");
    expect(wl2.topAlternatives[0]?.estimatedMonthlyUsd).toBe(7.39);
    expect(wl2.topAlternatives[1]?.modelId).toBe("openai:gpt-6-luna");
    expect(wl2.topAlternatives[1]?.estimatedMonthlyUsd).toBe(8.18);
  });
});
