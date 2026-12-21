# Pricing Sources — TokenTrim (Meterline LLM Cost Optimizer)

All model rates in `src/lib/pricing/catalog.ts` trace directly to the official provider pricing pages below.
Every entry follows the exact assignment verification format (`checked YYYY-MM-DD`).

> **Pricing Version:** `2026-12-21`  
> **Currency:** USD per 1 million tokens (`1M tokens`)  
> **Important Distinction:** All provider rates below are published list rates (with conservative assumptions documented where rates vary by time or tier). **Meterline's flat 20% committed-capacity discount is a hypothetical commercial assumption from the assignment brief, NOT a verified provider price.**

---

## Model Catalog Audit Summary (2026-12-21)

Before locking pricing math, all 18 entries from `src/lib/pricing/models.ts` were audited against official provider docs. Three real lifecycle/accuracy issues were caught and corrected:

1. **Retired Model Replaced — Google (`google:gemini-3-pro-preview`):** Deprecated and shut down on **2026-03-09**. Replaced with its active successor **`google:gemini-3.1-pro-preview`**.
2. **Legacy Alias Clarified — DeepSeek (`deepseek:deepseek-v4-flash` & `deepseek:deepseek-chat`):** Official docs list **`deepseek-v4-pro`** and **`deepseek-flash`** (served by `DeepSeek-V4.1-Flash-1214`). Both `deepseek-v4-flash` and `deepseek-chat` route to and bill identically as `deepseek-flash`. Updated catalog ID to `deepseek:deepseek-flash` (while keeping `deepseek:deepseek-chat` explicitly flagged as `legacy_alias`).
3. **Exact Serverless SKU — Meta Llama on Together AI:** Updated `meta_hosted:Llama-4-Maverick-17B-128E-Instruct` to the exact FP8 serverless SKU **`meta_hosted:Llama-4-Maverick-17B-128E-Instruct-FP8`**.

---

## OpenAI

- `gpt-6.3-astra`: input $8.00 / output $40.00 per 1M tokens (<=272K context; >272K: $16.00 / $60.00) — https://openai.com/api/pricing — checked 2026-12-21
  - Prompt caching: write $10.00 (30m TTL) / $20.00 (12h TTL) / read $0.40 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-21
  - Batch API (24h window): 50% off Standard (background 2h: 30% off; 8h: 40% off) — https://openai.com/api/pricing — checked 2026-12-21
- `gpt-6.2-sol`: input $2.00 / output $10.00 per 1M tokens (<=272K context; >272K: $4.00 / $15.00) — https://openai.com/api/pricing — checked 2026-12-21
  - Prompt caching: write $2.50 (30m TTL) / $5.00 (12h TTL) / read $0.10 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-21
  - Batch API (24h window): 50% off Standard — https://openai.com/api/pricing — checked 2026-12-21
- `gpt-6-luna`: input $0.10 / output $0.50 per 1M tokens (<=272K context; >272K: $0.20 / $0.75) — https://openai.com/api/pricing — checked 2026-12-21
  - Prompt caching: write $0.125 (30m TTL) / $0.25 (12h TTL) / read $0.01 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-21
  - Batch API (24h window): 50% off Standard — https://openai.com/api/pricing — checked 2026-12-21
- *Restriction note:* Data residency / regional compliance endpoints add a 10% surcharge (not added to baseline). Caching and batch discounts are modeled **non-stacking** conservatively.

## Anthropic

- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-21
  - Prompt caching: write $5.00 (5m TTL, 1.25x) / read $0.20 (0.05x) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-21
  - Batch API (24h): 50% off all token types; **stacks with prompt caching** — https://www.anthropic.com/pricing — checked 2026-12-21
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-21
  - Prompt caching: write $2.50 (5m TTL, 1.25x) / read $0.10 (0.05x) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-21
  - Batch API (24h): 50% off all token types; **stacks with prompt caching** — https://www.anthropic.com/pricing — checked 2026-12-21
- `claude-haiku-5-5`: input $0.10 / output $0.50 per 1M tokens (<=100K context; >100K: $0.50 / $2.50) — https://www.anthropic.com/pricing — checked 2026-12-21
  - Prompt caching: write $0.125 (5m TTL) / read $0.01 per 1M tokens (<=100K) — https://www.anthropic.com/pricing — checked 2026-12-21
  - Batch API (24h): 50% off all token types; **stacks with prompt caching** — https://www.anthropic.com/pricing — checked 2026-12-21
- *Restriction note:* 1-hour cache TTL writes cost 2x input (engine models 5-minute TTL conservatively). US-only `inference_geo` adds a 1.1x multiplier.

## Google (Gemini)

- `gemini-3.1-pro-preview`: input $2.00 / output $12.00 per 1M tokens (<=200K context; >200K: $4.00 / $18.00) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Prompt caching: write $2.00 (standard input rate; separate hourly storage fee excluded) / read $0.20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Batch API: 50% off Paid tier — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - *Lifecycle note:* Replaces retired `gemini-3-pro-preview` (shut down 2026-03-09).
- `gemini-3.8-flash`: input $0.75 / output $3.75 per 1M tokens (**introductory rate through 2026-12-31**; scheduled standard rate **$1.50 / $7.50 starting 2027-01-01**) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Prompt caching: write $0.75 / read $0.075 per 1M tokens (doubles to $0.15 read on 2027-01-01) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Batch API: 50% off Paid tier — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- `gemini-3.5-flash-lite`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Prompt caching: write $0.30 / read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
  - Batch API: 50% off Paid tier — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-21
- *Restriction note:* Context caching and Batch API require the Paid tier (not available on the Free tier).

## Mistral

- `mistral-large-latest`: input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Prompt caching: write N/A (no separate surcharge documented) / read $0.07 (10% of input) per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Batch API: 50% off synchronous pricing — https://mistral.ai/pricing — checked 2026-12-21
- `mistral-small-latest`: input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Prompt caching: write N/A / read $0.015 (10% rule per Mistral prompt caching docs) per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Batch API: 50% off synchronous pricing — https://mistral.ai/pricing — checked 2026-12-21
- `ministral-8b-latest`: input $0.15 / output $0.15 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Prompt caching: write N/A / read $0.015 (10% rule) per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
  - Batch API: 50% off synchronous pricing — https://mistral.ai/pricing — checked 2026-12-21
- *Restriction note:* Regional EU/US data-zone endpoints incur ~10% uplift over global pricing.

## DeepSeek

- `deepseek-v4-pro`: input $1.32 (peak) / output $3.96 (peak) per 1M tokens [Off-peak: $0.66 / $1.98] — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Prompt caching: automatic prefix cache, write N/A / read $0.044 (peak) [$0.022 off-peak] per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Batch API: **Unsupported** (`null` — no separate async Batch API product tier)
- `deepseek-flash` (served by `DeepSeek-V4.1-Flash-1214`): input $0.30 (peak) / output $1.20 (peak) per 1M tokens [Off-peak: $0.15 / $0.60] — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Prompt caching: automatic prefix cache, write N/A / read $0.006 (peak) [$0.003 off-peak] per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Batch API: **Unsupported** (`null`)
- `deepseek-chat` (legacy alias → routed to `deepseek-flash`): input $0.30 (peak) / output $1.20 (peak) per 1M tokens [Off-peak: $0.15 / $0.60] — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Prompt caching: read $0.006 (peak) [$0.003 off-peak] per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Batch API: **Unsupported** (`null`)
- *Billing rule:* Peak hours are `01:00–04:00` and `06:00–10:00 UTC` Mon–Fri (excl. Chinese public holidays). Off-peak is 50% of peak. Our engine uses conservative **Peak** rates as the baseline so bills are never underestimated.

## Meta Llama (Hosted — Together AI Serverless)

- `meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8`: input $0.27 / output $0.85 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
  - Prompt caching: **Unverified / set `null`** (serverless cache is best-effort/short-lived with no guaranteed SLA or rate verified per SKU)
  - Batch API: **Unverified / set `null`** (Together offers an async Batch API, but the 50% discount applies only to selected SKUs such as audio models, not verified for serverless Llama chat)
- `meta-llama/Llama-4-Scout-17B-16E-Instruct`: input $0.18 / output $0.59 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
  - Prompt caching: **Unverified / set `null`**
  - Batch API: **Unverified / set `null`**
- `meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo`: input $0.18 / output $0.18 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
  - Prompt caching: **Unverified / set `null`**
  - Batch API: **Unverified / set `null`**

---

## Hypothetical Commercial Offer (NOT a Provider List Price)

- **Meterline Committed Capacity:** Flat **20% discount** applied to remaining list-price optimized monthly spend (after Downgrade, Smart Routing, Prompt Caching, and Batch Processing). Explicitly mandated by the assignment brief and labeled hypothetical throughout the code, API response, and UI.
