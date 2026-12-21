import type { QualityRequirement, TaskType } from "@/types";

/**
 * Assumed share of "easy" requests routed to the cheapest small-tier model
 * when smart routing is eligible (and qualityRequirement !== "must_stay_frontier").
 *
 * These are conservative engineering heuristics, NOT measured user traces.
 * Never assume 100% routing savings.
 */
export const DEFAULT_ROUTING_SPLIT_BY_TASK: Record<
  TaskType,
  { splitPct: number; rationale: string }
> = {
  classification_extraction: {
    splitPct: 50,
    rationale: "Half of structured tagging/extraction payloads typically have unambiguous rules a small model handles reliably.",
  },
  chat: {
    splitPct: 35,
    rationale: "Roughly a third of support/product chats are routine FAQs, greetings, or triage intents.",
  },
  rag_qa: {
    splitPct: 25,
    rationale: "A quarter of grounded lookups answer directly from a single retrieved snippet.",
  },
  summarisation: {
    splitPct: 25,
    rationale: "Short, clean documents can be summarized by smaller models without nuance loss.",
  },
  code_generation: {
    splitPct: 15,
    rationale: "Only boilerplate, formatting, and trivial helper edits safely route to small models.",
  },
  agentic_multistep: {
    splitPct: 10,
    rationale: "Most multi-step tool loops stay on the primary model; only simple routing/check steps offload.",
  },
};

export const MIN_QUALITY_SCORE_BY_REQUIREMENT: Record<
  QualityRequirement,
  1 | 2 | 3
> = {
  must_stay_frontier: 3,
  good_enough: 2,
  cheapest_that_works: 1,
};

/**
 * Conservative prompt cache hit rate applied to repeated-prefix input tokens.
 * The remaining 20% pays the cache write rate (or standard input rate when a
 * provider has no separate write fee) to account for TTL expirations and cold starts.
 */
export const ASSUMED_CACHE_HIT_RATE = 0.8;

/** Ordered waterfall labels exposed in API responses and UI methodology notes. */
export const WATERFALL_LEVER_ORDER: string[] = [
  "1. Model downgrade (cheapest model meeting task quality tier)",
  "2. Smart routing (weighted split of easy requests to smallest model)",
  "3. Prompt caching (repeated prefix with write/miss amortization)",
  "4. Batch processing (24h async share honoring provider support & stacking)",
  "5. Meterline committed capacity (hypothetical flat 20% off remaining list spend)",
];
