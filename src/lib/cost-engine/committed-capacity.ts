import { THRESHOLDS } from "@/config/app";
import type { LeverStepTrace } from "@/types";
import { roundUsd } from "./currency";

export interface CommittedCapacityResult {
  spendBeforeUsd: number;
  eligibleSpendUsd: number;
  savingsUsd: number;
  spendAfterUsd: number;
  discountPct: number;
  trace: LeverStepTrace;
}

/**
 * Step 5: Hypothetical Meterline committed-capacity discount.
 *
 * Applies the assignment brief's assumed flat 20% discount strictly to the
 * remaining list-price optimized spend AFTER Steps 1–4.
 * Clearly marked `isHypothetical: true` — this is a commercial assumption,
 * NOT a verified provider list price.
 */
export function calculateCommittedCapacity(
  listOptimizedMonthlyUsd: number,
  discountPct: number = THRESHOLDS.meterlineCommittedDiscountPct
): CommittedCapacityResult {
  const safeBase = Math.max(0, listOptimizedMonthlyUsd);
  const safeDiscount = Math.min(1, Math.max(0, discountPct));
  const savingsUsd = safeBase * safeDiscount;
  const spendAfterUsd = safeBase - savingsUsd;

  return {
    spendBeforeUsd: safeBase,
    eligibleSpendUsd: safeBase,
    savingsUsd,
    spendAfterUsd,
    discountPct: safeDiscount,
    trace: {
      lever: "committed_capacity",
      label: "Meterline committed capacity (hypothetical)",
      order: 5,
      applied: savingsUsd > 0,
      isHypothetical: true,
      spendBeforeUsd: roundUsd(safeBase),
      eligibleSpendUsd: roundUsd(safeBase),
      savingsUsd: roundUsd(savingsUsd),
      spendAfterUsd: roundUsd(spendAfterUsd),
      summary: `Hypothetical flat ${Math.round(safeDiscount * 100)}% Meterline committed-use discount applied to remaining list-price spend.`,
      assumptions: [
        `Assumed flat ${Math.round(safeDiscount * 100)}% discount on top of already-optimized list-price spend (per Meterline assignment brief).`,
        "Shown separately from public list-price optimizations so both figures remain independently auditable.",
      ],
      limitations: [
        "HYPOTHETICAL COMMERCIAL OFFER — not a published provider API rate. Actual committed-capacity terms depend on contract volume, providers, and minimum spend.",
      ],
    },
  };
}
