# Database Design — PostgreSQL (Neon) + Prisma ORM

## 1. Design Principles

- **Separation of Public vs. Private Data:** Public shareable report data (`Report`) lives separately from lead/PII data (`Lead`), making accidental leakage in public API routes and Server Components structurally difficult.
- **Snapshot Immutability:** Saved reports store a snapshot of the workload inputs, calculated results, and `pricingVersion` date so historical share links remain reproducible even when model prices change later.
- **Minimal Schema:** Only entities required by MVP features (plus clean hooks for future price-drop alerts). No auth/user tables because login is intentionally excluded.
- **Atomic AI Spend Safety:** Daily LLM usage and estimated cost tracked in Upstash Redis (fast atomic check on hot path) and optionally logged to `AiUsageDaily` in PostgreSQL for auditability.

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    Report ||--o{ WorkloadLine : "contains"
    Report ||--o| Lead : "captured_from"
    Lead ||--o{ PriceAlert : "subscribes_to"

    Report {
        string id PK "cuid"
        string slug UK "short URL-safe public ID"
        string pricingVersion "e.g. 2026-12-19"
        float currentMonthlyUsd
        float optimizedMonthlyUsd
        float monthlySavingsUsd
        float annualSavingsUsd
        float committedCapacitySavingsUsd
        json leverBreakdownJson "downgrade, caching, batch, routing totals"
        json resultsSnapshotJson "per-line breakdown + top-3 alternatives"
        boolean isEfficient "< $50/mo savings flag"
        datetime createdAt
        datetime updatedAt
    }

    WorkloadLine {
        string id PK "cuid"
        string reportId FK
        string name "optional user label"
        string provider
        string modelId
        int requestsPerMonth
        int avgInputTokens
        int avgOutputTokens
        string taskType
        string qualityRequirement
        float repeatedPrefixPct
        float batchEligiblePct
        boolean wasAiInferred
        int sortOrder
    }

    Lead {
        string id PK "cuid"
        string reportId FK "nullable for standalone alerts"
        string email
        string companyName "nullable, NEVER exposed publicly"
        string role "nullable"
        string monthlySpendBand "nullable"
        string intent "save_report | meterline_call | price_alert"
        boolean emailSent
        datetime emailSentAt "nullable"
        datetime createdAt
    }

    PriceAlert {
        string id PK "cuid"
        string leadId FK
        json trackedModelsJson "array of provider:modelId"
        boolean active
        datetime createdAt
    }

    AiUsageDaily {
        string id PK "cuid"
        string dateKey UK "YYYY-MM-DD UTC"
        int requestCount
        int estimatedInputTokens
        int estimatedOutputTokens
        float estimatedCostUsd
        datetime updatedAt
    }
```

## 3. Important Indexes & Constraints

- `Report.slug`: `UNIQUE` index for O(1) lookups on `/report/[slug]` and `/api/reports/[slug]`.
- `WorkloadLine.reportId`: index with `onDelete: Cascade`.
- `Lead.email`: non-unique index (a user may run multiple reports over time).
- `Lead.reportId`: unique optional FK (`String? @unique`) if one primary lead captures a saved report, or non-unique if multiple emails can save the same public report — **decision:** keep `reportId` non-unique so someone viewing a friend's report can subscribe separately without failing a unique constraint.
- `AiUsageDaily.dateKey`: `UNIQUE` (`YYYY-MM-DD` UTC) for safe atomic upsert/increment.

## 4. PII Protection Rule (Enforced in Code)

Public serializers (`src/lib/db/report-queries.ts`) MUST use explicit Prisma `select` allowlists — **never** `include: { leads: true }` — guaranteeing `email`, `companyName`, `role`, and `monthlySpendBand` never leave the server on public routes or Server Component props.

## 5. Why Neon + Prisma?

- **Neon:** Serverless PostgreSQL with instant branching, generous free tier, zero cold-start headache for Vercel serverless functions using pooled connection strings (`DATABASE_URL` pooled + `DIRECT_URL` for migrations).
- **Prisma:** Type-safe queries synced with TypeScript strict mode, declarative schema migrations (`prisma migrate deploy` on prod), readable schema file.
