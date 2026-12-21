# Cost Engine Design — Deterministic & Zero Double-Counting

## 1. Core Architectural Principle

**Zero AI in the math.** Every calculation is performed by pure, deterministic, unit-tested TypeScript functions inside `src/lib/cost-engine/`.  
Pricing data (`src/lib/pricing/`) is strictly decoupled from calculation logic so prices can be updated and audited against `PRICING_SOURCES.md` without touching math code.

## 2. Pricing & Model Metadata Structure

Each model entry in `src/lib/pricing/catalog.ts` follows a strict schema:

```ts
export interface ModelPricing {
  id: string;                      // canonical ID, e.g. "openai:..."
  provider: ProviderId;            // openai | anthropic | google | mistral | deepseek | meta_hosted
  providerDisplayName: string;     // e.g. "OpenAI", "Meta (via Groq)"
  displayName: string;             // human-readable name
  tier: 'flagship' | 'mid' | 'small';
  inputPer1M: number;              // USD per 1M input tokens
  outputPer1M: number;             // USD per 1M output tokens
  cacheReadPer1M: number | null;   // null if provider does not support prompt caching
  cacheWritePer1M: number | null;  // null if no separate write fee (or same as input)
  batchDiscountPct: number | null; // e.g. 0.50 for 50% off; null if unsupported
  taskQualityTier: Record<TaskType, 1 | 2 | 3>; // 3 = frontier, 2 = strong/mid, 1 = basic/small
  sourceUrl: string;               // official pricing URL verified in PRICING_SOURCES.md
  benchmarkSourceUrl: string;      // public benchmark/doc URL cited in MODEL_TIERS.md
  lastVerified: string;            // YYYY-MM-DD
}
```

> **Verification Rule:** No placeholder or invented prices may ship. During Phase 4 (Day 2), every field above will be populated from official provider pricing pages with the verification date recorded.

## 3. Sequential Optimization Order (Preventing Double-Counting)

Levers interact multiplicatively — adding standalone savings from each lever on top of the original bill overstates savings and loses engineer trust immediately.

We apply levers in this exact **waterfall sequence** per workload line, tracking `remainingCostUsd` after each step:

```text
Step 0: Baseline (Current Monthly Cost)
   │   base = requests * ((avgIn / 1e6) * curr.inputPer1M + (avgOut / 1e6) * curr.outputPer1M)
   ▼
Step 1: Model Downgrade
   │   Pick cheapest eligible model whose taskQualityTier[taskType] meets qualityRequirement.
   │   (If user selected "must stay frontier", only tier-3 models qualify — may switch
   │    to a cheaper frontier peer, or stay on current model with $0 downgrade savings.)
   │   downgradeSavings = max(0, baseline - costAfterDowngrade)
   │   NOTE: All subsequent levers use the SELECTED model's rates — never the replaced model!
   ▼
Step 2: Smart Routing
   │   Only applied if the selected model after Step 1 is NOT already a small (tier-1) model
   │   AND task type has an appropriate easy-traffic split.
   │   Split share (conservative heuristics implemented in `src/lib/cost-engine/constants.ts`):
   │     - classification_extraction: 50% routed to cheapest small-tier model
   │     - chat: 35%
   │     - RAG/Q&A: 25%
   │     - summarisation: 25%
   │     - code generation: 15%
   │     - agentic/multi-step: 10%
   │   (If user chose "must_stay_frontier", routing share is strictly 0%!)
   │   routingSavings = max(0, costAfterDowngrade - costAfterRouting)
   ▼
Step 3: Prompt Caching
   │   Applied ONLY to the post-routing model buckets that have verified cacheReadPer1M.
   │   Assumes 80% cache hit rate / 20% cold misses (paying cacheWritePer1M or inputPer1M).
   │   If cacheReadPer1M is null (e.g., Together AI Llama serverless) OR net savings <= 0,
   │   cachingSavings = 0 and caching is NOT recommended.
   ▼
Step 4: Batch Pricing (24-hour Async Traffic)
   │   Applied ONLY to batchEligiblePct of remaining spend where batchDiscountPct != null
   │   (DeepSeek and Together AI Llama serverless are strictly null → $0).
   │   Stacking rule:
   │     - Anthropic (`batchStacksWithCaching: true`): applies to post-cache eligible share.
   │     - OpenAI, Google, Mistral (`false`): excludes already-cached prefix tokens so
   │       cached tokens are never double-discounted.
   ▼
   ══► LIST-PRICE OPTIMIZED MONTHLY COST = baseline - (downgrade + routing + caching + batch)
   ▼
Step 5: Meterline Committed Capacity (Separate Layer — 20% flat off list price)
       committedCapacitySavings = listOptimizedMonthlyCost * 0.20
       finalMonthlyWithMeterline = listOptimizedMonthlyCost - committedCapacitySavings
       CLEARLY LABELED as Meterline's assumed flat 20% committed-use discount, shown distinctly
       from public list-price optimizations so users trust both numbers independently.
```

### Mathematical Invariant (Verified by Unit Test)
For every workload line:
$$\text{downgradeSavings} + \text{routingSavings} + \text{cachingSavings} + \text{batchSavings} \equiv \text{baseline} - \text{listOptimizedCost}$$
and
$$\text{listOptimizedCost} - \text{committedCapacitySavings} \equiv \text{finalMonthlyWithMeterline}$$
with every savings term $\ge 0$ and total savings $\le \text{baseline}$ (never >100%).

## 4. Top-3 Model Alternatives Comparison

For each workload line, rank all models meeting `qualityRequirement` for `taskType` (including the current model for reference if helpful) by estimated monthly cost *including applicable caching/batch*, returning the **top 3 options** with:
- Model name & provider
- Estimated monthly cost & savings vs. current
- Quality tier badge (`Frontier`, `Mid-Tier`, `Efficient / Small`)
- Explicit 1-sentence **trade-off** note (e.g., *"Lowest cost for tier; slightly higher latency or smaller context window compared to current model."*)

## 5. Honest Low-Savings Thresholds

- **High Savings (`totalMonthlySavings >= $1,000`):** Prominently surface Meterline CTA ("Book a committed-capacity review").
- **Healthy Savings (`$50 <= totalMonthlySavings < $1,000`):** Show clear list-price savings + optional Meterline note.
- **Already Efficient (`totalMonthlySavings < $50`):** Explicitly say *"Your stack is already well-optimized"* — do NOT invent savings — and surface the *"Notify me when prices drop for my stack"* email signup.

## 6. Known Calculation Limitations (Phase 4 Audit — 2026-12-21)

1. **Minimum cacheable prefix length is not enforced:** Providers enforce minimum prefix sizes before caching activates (e.g., 1,024+ tokens on many OpenAI/Anthropic tiers, 64-token alignment on Mistral). Short prefixes (such as 40% of 600 tokens = 240 tokens/req) may earn `$0` real-world cache savings until repeated context exceeds the provider minimum.
2. **Base-cost tie-breaking in Step 1 Downgrade:** Step 1 selects the cheapest model using standard pre-cache, pre-batch base cost. When two models tie (e.g., `openai:gpt-6-luna` and `anthropic:claude-haiku-5-5` both at `$18.00`), the first catalog match wins Step 1, while `topAlternatives` evaluates post-cache/post-batch costs (showing Haiku 5.5 at `$7.39` vs. Luna at `$8.18` because Anthropic stacks batch + caching).
3. **Hardcoded routing split heuristics:** Task-type splits (`50/35/25/25/15/10%`) live in `src/lib/cost-engine/constants.ts` and are not yet user-configurable sliders in the UI/API.
4. **Expiring intro pricing warning-only:** `google:gemini-3.8-flash` is flagged `introductory_expiring` (`$0.75/$3.75` through `2026-12-31`, doubling to `$1.50/$7.50` on `2027-01-01`). Updating rates on/after `2027-01-01` requires a manual catalog version bump (no automatic clock-based price switching).
5. **Reconciliation vs. raw trace rounding:** `levers` absorbs sub-cent rounding residue (`<= $0.03`) into the largest active lever so `current - sum(levers) === optimized` to `$0.00`; individual `leverTraces` display independently rounded intermediate values.

