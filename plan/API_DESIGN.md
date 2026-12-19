# API Design — Next.js Route Handlers

All endpoints live under `src/app/api/`, validate inputs with **Zod**, return consistent JSON envelopes, enforce server-side abuse protections, and never expose stack traces or secret keys.

## Standard Error Envelope

```json
{
  "error": {
    "code": "RATE_LIMITED | VALIDATION_ERROR | AI_UNAVAILABLE | DAILY_CAP_REACHED | NOT_FOUND | INTERNAL_ERROR",
    "message": "Human-readable message suitable for display.",
    "details": []
  }
}
```

---

## 1. `POST /api/intake` — Plain-English AI Workload Extraction

Converts natural-language workload descriptions into editable structured workload lines using **Google Gemini API**. This is the **only** AI-powered endpoint.

- **Abuse Protection:**
  - Upstash Redis IP rate limit (e.g., `10 requests / 10 minutes / IP`)
  - Max input length: `2,000` characters (enforced by Zod)
  - Hard daily spend cap: **$5.00/day** tracked atomically in Redis (conservative token cost estimate reserved before calling Gemini, reconciled after). Request timeout: `8s`.
- **Request Body:**
  ```json
  {
    "description": "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "workloads": [
      {
        "name": "Support bot",
        "provider": "openai",
        "modelId": "gpt-...",
        "requestsPerMonth": 40000,
        "avgInputTokens": 1200,
        "avgOutputTokens": 250,
        "taskType": "chat",
        "qualityRequirement": "good_enough",
        "repeatedPrefixPct": 40,
        "batchEligiblePct": 0,
        "inferredFields": ["provider", "modelId", "avgInputTokens", "avgOutputTokens", "qualityRequirement", "repeatedPrefixPct"],
        "confidenceNote": "System prompt length and token counts were inferred from 'support bot' and 'long system prompt'."
      }
    ],
    "warnings": []
  }
  ```
- **Failure / Fallback Responses:**
  - `400 VALIDATION_ERROR`: empty or >2,000 chars.
  - `429 RATE_LIMITED`: IP quota exceeded (includes `Retry-After` header).
  - `503 DAILY_CAP_REACHED`: global $5/day safety cap hit — UI cleanly instructs user to use manual form.
  - `502 AI_UNAVAILABLE` (or timeout/invalid JSON/Zod failure): returns safe fallback message; UI keeps manual form usable with user's raw text intact.

---

## 2. `POST /api/analyze` — Deterministic Cost Preview

Runs the deterministic cost engine server-side for a set of validated workload lines without saving to the database or capturing an email. *(Note: Because the engine is pure, deterministic TypeScript with zero secrets, instant live recalculation can also run directly on the client with the same module while `POST /api/reports` ALWAYS recomputes server-side before saving so saved reports cannot be tampered with.)*

- **Request Body:** `{ "workloads": WorkloadLineInput[] }` (max 15 lines).
- **Response `200 OK`:** Full `CostAnalysisResult` (totals, lever breakdown, per-line breakdown, top-3 alternatives per line, assumptions metadata, `pricingVersion`).
- **Errors:** `400 VALIDATION_ERROR`.

---

## 3. `POST /api/reports` — Save Report + Lead Capture + Email

Validates workloads, **recomputes costs deterministically on the server** (never trusts client-submitted dollar totals), creates the `Report` + `WorkloadLine` + `Lead` records in a Prisma transaction, and triggers a Resend email with the shareable report URL.

- **Abuse Protection:**
  - Upstash Redis IP rate limit (e.g., `5 requests / 10 minutes / IP`)
  - Zod email format validation & max string lengths on optional fields
- **Request Body:**
  ```json
  {
    "email": "founder@acme.com",
    "companyName": "Acme",
    "role": "CTO",
    "monthlySpendBand": "1k_5k",
    "intent": "save_report",
    "workloads": [ /* WorkloadLineInput[] */ ]
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "slug": "a8k2m9p4",
    "reportUrl": "https://.../report/a8k2m9p4",
    "emailSent": true,
    "summary": {
      "currentMonthlyUsd": 3420.50,
      "optimizedMonthlyUsd": 1180.20,
      "annualSavingsUsd": 26883.60
    }
  }
  ```
  *Note: If Resend temporarily fails after the DB transaction succeeds, still return `201` with `emailSent: false` and show the shareable URL immediately so the user never loses their report.*

---

## 4. `GET /api/reports/[slug]` — Public Report Payload

Returns the saved public report for sharing/preview.

- **Privacy Guarantee:** Explicitly selects public columns only. **NEVER returns `email`, `companyName`, `role`, or `monthlySpendBand`.**
- **Response `200 OK`:** `{ slug, pricingVersion, createdAt, workloads, results }`.
- **Errors:** `404 NOT_FOUND`.

---

## 5. `POST /api/alerts` — Price-Drop Alert Signup

Used on the honest "already efficient / <$50/month savings" banner (and optional from results page).

- **Abuse Protection:** Upstash Redis IP rate limit (`5 requests / 10 minutes / IP`) + Zod validation.
- **Request Body:** `{ "email": "...", "trackedModels": ["openai:..."], "reportSlug": "..." }`.
- **Response `201 Created`:** `{ "subscribed": true }`.

---

## 6. Dynamic OG Image — `/report/[slug]/opengraph-image.tsx`

Uses Next.js `ImageResponse` (`next/og`, 1200×630 PNG) to render a crisp, high-contrast social card displaying:
- Brand mark (**TokenTrim** by Meterline)
- Current monthly spend → Optimized monthly spend
- Big headline **Annual Savings** (or "Already Optimized" if <$50/mo)
- Number of workloads & models analyzed
- **Zero PII** (no email or company name)

---

## 7. Daily AI Spend Cap Enforcement Design ($5/day Max)

1. Before calling Gemini in `/api/intake`:
   - Estimate worst-case cost per request conservatively: `(maxInputTokens * inputRate) + (maxOutputTokens * outputRate)` (e.g., ceiling ~$0.01/request on Flash-tier model — exact math tied to verified pricing in Phase 3).
   - Atomically increment Redis key `ai:spend:YYYY-MM-DD` (in micro-dollars / integer cents to avoid float drift) with 48h TTL.
   - If projected spend exceeds `DAILY_AI_SPEND_CAP_USD` (hard-defaulted to `5.00`, never higher than `5.00` via env parse guard), decrement/reject immediately with `503 DAILY_CAP_REACHED`.
2. Enforce `maxOutputTokens` on the Gemini call itself so a single adversarial prompt cannot produce runaway tokens.
3. Also configure a hard billing budget alert / cap in Google AI Studio / GCP Console as defense-in-depth.
4. When the cap is hit: `/api/intake` stops making outbound LLM calls immediately and returns a clear message prompting the user to complete the manual form (zero downtime for the calculator itself).
