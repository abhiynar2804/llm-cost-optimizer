# Automated Tests — TokenTrim (Meterline LLM Cost Optimizer)

Automated testing uses **Vitest** (`npm run test`).  
Current suite: **27 tests across 4 test files** (exceeds the assignment minimum of 8 tests: ≥5 cost-engine incl. non-double-counting proof + ≥2 AI intake validation tests).

---

## How to Run

```bash
# Run full test suite once (used in CI)
npm run test

# Watch mode during local development
npm run test:watch

# Run only cost-engine tests
npx vitest run tests/cost-engine

# Run only AI validation & abuse-guard tests
npx vitest run tests/validation
```

---

## Test Inventory

### 1. Cost Engine — `tests/cost-engine/cost-engine.test.ts` (15 tests)

All monetary assertions use **hand-calculated expected values** against either verified catalog rates (`2026-12-21`) or a controlled synthetic catalog — never repeating implementation formulas.

| # | Test Name | What It Covers |
| :---: | :--- | :--- |
| 1 | `matches MODEL_CATALOG IDs 1-to-1 and passes Zod schema validation` | Enforces 1-to-1 parity between dropdown catalog (`models.ts`) and pricing catalog (`catalog.ts`), validates all 18 entries against `modelPricingSchema`. |
| 2 | `calculates basic input/output per-million-token spend exactly` | Hand-calculated OpenAI `gpt-6.3-astra` baseline (`100K × 1K in @ $8 + 100K × 500 out @ $40 = $2,800.00`). |
| 3 | `applies long-context tier automatically when avgInputTokens exceeds threshold` | Hand-calculated Claude Haiku 5.5 `>100K` tier switch (`$0.50/$2.50` = `$77.50`). |
| 4 | `picks cheapest qualifying model and blocks ineligible small models` | Quality-aware downgrade picks Mid (`$14,000`) over Small (`$3,000`, ineligible for `"good_enough"` chat). |
| 5 | `routes only the assumed easy split (never 100%) and skips must_stay_frontier` | Weighted 35% chat split (`$10,150`, saving `$3,850`) + confirms `0%` routing for `"must_stay_frontier"`. |
| 6 | `accounts for 80% cache hits and 20% cache writes accurately` | Hand-calculated Mid effective prefix rate (`$1.32/1M`) yielding `$1,340.00` caching savings. |
| 7 | `returns $0 caching savings when write fee exceeds read savings (negative ROI)` | Proves engine refuses to recommend caching when write fees outweigh read discounts (`0%` hit rate). |
| 8 | `excludes cached prefix tokens on non-stacking providers and stacks on Anthropic-style providers` | Hand-calculated non-stacking (`$600` on `$1,200`) vs. stacking (`$732` on `$1,464`) batch discounts. |
| 9 | `applies flat 20% strictly to remaining list-price spend and marks it hypothetical` | Meterline 20% offer (`$200` off `$1,000`) with `isHypothetical: true` and waterfall order `5`. |
| 10 | **`reconciles every single dollar from baseline through all 5 sequential levers`** | **Zero double-counting proof:** hand-calculates every step (`$12,000 → $5,000 → $3,670 → $2,681.75 → $2,118.56 → $1,694.85`), verifies lever sum equals `current - optimized`, verifies `annual = 12 × monthly`, and asserts monotonic non-increasing `leverTraces`. |
| 11 | `aggregates multiple workload lines cleanly and respects DeepSeek/Together AI limitations` | Multi-line totals, DeepSeek `null` Batch API (`$0`), Together AI `null` cache/batch, top-3 alternatives cap. |
| 12 | `throws UnsupportedModelError for unknown or retired model IDs` | Confirms retired `google:gemini-3-pro-preview` is rejected explicitly instead of silently substituted. |
| 13 | `handles zero requests and zero cache/batch percentages cleanly without NaN` | Zero-traffic edge case returns `$0`, `0%`, `isEfficient: true`, and no `NaN`. |
| 14 | `disables caching when prefix tokens fall below provider minimum or threshold is null` | Proves 240-token prefix (`< 1,024` min) and `null` threshold produce `$0` caching savings. |
| 15 | `ranks tied base-cost models by complete supported post-cache/post-batch cost (Haiku 5.5 vs GPT-6 Luna)` | Proves Step 1 selects `claude-haiku-5-5` (`$29.95`) over `gpt-6-luna` (`$34.90`) and matches `topAlternatives[0]`. |

### 2. AI Intake Validation & Abuse Protection — `tests/validation/ai-intake.test.ts` (10 tests)

| # | Test Name | What It Covers |
| :---: | :--- | :--- |
| 1 | `contains at least 6 providers with flagship, mid, and small models each` | Catalog coverage check (6 providers × 3 tiers = 18 models). |
| 2 | `rejects empty, too-short, and over-limit descriptions` | Request length bounds (`10–2,000` chars). |
| 3 | `accepts a valid multi-line structured JSON payload and preserves inferredFields` | Full multi-line extraction validation & `inferredFields` badge array. |
| 4 | `strips accidental markdown code fences around valid JSON` | Defensive cleanup when LLMs wrap JSON in ```` ```json ```` fences. |
| 5 | `rejects malformed JSON and schema-invalid payloads` | Malformed syntax, invalid `taskType` enum, out-of-range `repeatedPrefixPct > 100`. |
| 6 | `normalizes unrecognized/legacy model IDs safely and flags them as inferred` | Legacy `gpt-4-turbo-preview` maps safely to active flagship with warning. |
| 7 | `drops unknown field names from inferredFields and fixes mismatched provider` | Prevents hallucinated field names & cross-provider mismatches. |
| 8 | `strictly clamps DAILY_AI_SPEND_CAP_USD to a maximum of $5.00` | Proves env misconfiguration cannot raise the daily cap above `$5.00`. |
| 9 | `blocks AI spend reservations once the daily cap is reached` | Atomic spend reservation blocks calls once projected spend exceeds cap. |
| 10 | `rate limits excessive requests from the same IP` | Per-IP sliding window blocks request #11 while leaving other IPs unaffected. |

### 3. Phase 4 Sample Audit Regression Fixture — `tests/cost-engine/sample-audit.test.ts` (1 test)

| # | Test Name | What It Covers |
| :---: | :--- | :--- |
| 1 | `reproduces exact hand-calculated results for both workloads and combined totals` | Locks exact independently hand-calculated figures for the 2-workload smoke test (`Support Bot` + `Nightly Tagging`: `$1,808.00 → $20.51`, savings `$1,787.49/mo`, `$21,449.88/yr`), Ministral 8B winning WL2 (`$8.32` vs `$9.00` due to 64-token vs 1024-token cache min), zero double-counting reconciliation, and `topAlternatives[0]` matching `recommendedModelId`. |

---

## Integration Tests Planned (Phase 6)
- Public report serializer PII-stripping test (`email`, `companyName`, `role`, `monthlySpendBand` absent from `PublicReportDto`).
### 4. Privacy: `tests/privacy/public-report.test.ts` (1 test)

Checks that the public report query never selects leads and that email and company name are absent from the result.
