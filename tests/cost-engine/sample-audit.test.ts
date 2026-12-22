import { describe, expect, it } from "vitest";
import { analyzeWorkloads } from "@/lib/cost-engine";
import type { WorkloadLineInput } from "@/types";

/**
 * Reproducible regression fixture for the exact 2-workload sample used in the
 * Phase 4 POST /api/analyze smoke test (updated after targeted Fixes 1 & 2).
 *
 * Every expected figure below was independently hand-calculated from official
 * catalog rates verified on 2026-12-21:
 *
 * WL1 — Support Bot (openai:gpt-6.3-astra → mistral:mistral-small-latest + 35% Ministral 8B)
 *   Baseline:  72M in × $8.00 + 12.8M out × $40.00 = $576.00 + $512.00 = $1,088.00
 *   Downgrade: 72M in × $0.15 + 12.8M out × $0.60  = $10.80  + $7.68   = $18.48   (raw save $1,069.52; reconciled $1,069.51)
 *   Routing:   65% Small ($12.0120) + 35% Ministral 8B ($4.4520)       = $16.4640 (save $2.0160 → $2.02)
 *   Caching:   990 prefix tokens/req (>= 64 min on Mistral)
 *              39.6M prefix (55%) × ($0.15 - (0.8×$0.015 + 0.2×$0.15)) = 39.6M × $0.108 = $4.2768 → $4.28
 *   Post-cache: $16.4640 - $4.2768 = $12.1872 → $12.19
 *   Batch:     0% eligible → $0.00
 *   Meterline: 20% × $12.1872 = $2.43744 → $2.44 (final $9.74976 → $9.75)
 *
 * WL2 — Nightly Tagging (anthropic:claude-opus-5-5 → mistral:ministral-8b-latest)
 *   Baseline:  120M in × $4.00 + 12M out × $20.00 = $480.00 + $240.00 = $720.00
 *   Why Ministral 8B wins over GPT-6 Luna & Haiku 5.5 after Fixes 1 & 2:
 *     - WL2 has 240 prefix tokens/req (40% of 600). OpenAI & Anthropic require 1,024+
 *       prefix tokens, so both get $0 caching → $18.00 × 50% batch = $9.00.
 *     - Mistral Ministral 8B aligns prefix caching at 64 tokens (240 >= 64):
 *       Base: 120M × $0.15 + 12M × $0.15 = $18.00 + $1.80 = $19.80 (downgrade save $700.20)
 *       Caching: 48M prefix × ($0.15 - (0.8×$0.015 + 0.2×$0.15)) = 48M × $0.108 = $5.184 → $5.18
 *       Post-cache: $19.80 - $5.184 = $14.616 (uncached in $10.80 + out $1.80 = $12.60)
 *       Batch (100%, non-stacking): 50% × $12.60 = $6.30
 *       Post-batch: $14.616 - $6.30 = $8.316 → $8.32 (beats Luna/Haiku at $9.00!)
 *   Meterline: 20% × $8.316 = $1.6632 → $1.66 (final $6.6528 → $6.65)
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
    expect(result.optimizedMonthlyUsd).toBe(20.51);
    expect(result.monthlySavingsUsd).toBe(1_787.49);
    expect(result.annualSavingsUsd).toBe(21_449.88);
    expect(result.leverTotals.downgradeUsd).toBe(1_769.71);
    expect(result.leverTotals.routingUsd).toBe(2.02);
    expect(result.leverTotals.cachingUsd).toBe(9.46);
    expect(result.leverTotals.batchUsd).toBe(6.3);
    expect(result.committedCapacitySavingsUsd).toBe(4.1);
    expect(result.finalWithMeterlineMonthlyUsd).toBe(16.4);
    expect(result.qualifiesForMeterlineCall).toBe(true);
    expect(result.isEfficient).toBe(false);

    // Zero double-counting reconciliation check
    expect(
      result.leverTotals.downgradeUsd +
        result.leverTotals.routingUsd +
        result.leverTotals.cachingUsd +
        result.leverTotals.batchUsd
    ).toBeCloseTo(result.currentMonthlyUsd - result.optimizedMonthlyUsd, 2);

    // Line 1: Support Bot (990 prefix tokens/req >= 64 min on Mistral)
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

    // Line 2: Nightly Tagging (Ministral 8B wins at $8.32 because 240 tokens >= 64 min)
    const wl2 = result.lines[1]!;
    expect(wl2.currentModelId).toBe("anthropic:claude-opus-5-5");
    expect(wl2.recommendedModelId).toBe("mistral:ministral-8b-latest");
    expect(wl2.routingTargetModelId).toBeNull();
    expect(wl2.routingSplitPct).toBe(0);
    expect(wl2.currentMonthlyUsd).toBe(720.0);
    expect(wl2.levers.downgradeUsd).toBe(700.2);
    expect(wl2.levers.routingUsd).toBe(0);
    expect(wl2.levers.cachingUsd).toBe(5.18);
    expect(wl2.levers.batchUsd).toBe(6.3);
    expect(wl2.optimizedMonthlyUsd).toBe(8.32);
    expect(wl2.levers.committedCapacityUsd).toBe(1.66);
    expect(wl2.finalWithMeterlineMonthlyUsd).toBe(6.65);

    // Recommended model matches #1 in topAlternatives ($8.32 < $9.00)
    expect(wl2.topAlternatives[0]?.modelId).toBe(wl2.recommendedModelId);
    expect(wl2.topAlternatives[0]?.isRecommended).toBe(true);
    expect(wl2.topAlternatives[0]?.estimatedMonthlyUsd).toBe(8.32);
    expect(wl2.topAlternatives[1]?.modelId).toBe("openai:gpt-6-luna");
    expect(wl2.topAlternatives[1]?.estimatedMonthlyUsd).toBe(9.0);
  });
});
