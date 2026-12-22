# Daily Progress Log (Internal Working Tracker)

> This is an internal planning tracker. The submission-required `BUILD_LOG.md` at the repo root will follow the **exact** PDF format (`## Day X — YYYY-MM-DD`, `Hours worked`, `Shipped today`, `Learned`, `Stuck on`, `Tomorrow`) and only record actual, honest work completed each day.

---

## Day 1 — 2026-12-19 (Phase 1: Planning & Foundation)
- **Completed:**
  - Read and analyzed all 8 pages of the Meterline Round 1 PDF assignment.
  - Audited workspace (`d:\Internships\Credex`): confirmed fresh directory, Node.js `v24.19.0`, Git `2.47.0`, GitHub CLI (`gh`) not installed.
  - Created `plan/` directory with all 8 planning documents (`PROJECT_OVERVIEW.md`, `REQUIREMENTS_CHECKLIST.md`, `IMPLEMENTATION_ROADMAP.md`, `DATABASE_DESIGN.md`, `API_DESIGN.md`, `COST_ENGINE_DESIGN.md`, `UI_UX_PLAN.md`, `DAILY_PROGRESS.md`).
  - Created initial `README.md`, `.env.example`, and `.gitignore`.
- **Pending:**
  - GitHub CLI installation & user authentication (to create public repo `llm-cost-optimizer` and push `main`/`develop`).
  - Approval to proceed to Phase 2 (Next.js scaffolding, Prisma schema, strict TS setup).
  - External accounts/keys to gather before Phases 2–7: Neon, Google Gemini API, Resend, Upstash Redis, Vercel.
- **Blockers:**
  - `gh` CLI is not currently installed on this machine; remote GitHub repo creation requires `gh` (installed + authenticated) or manual repo creation by user.
- **Next Steps:**
  - Install/authenticate `gh` (or connect manually created remote URL), commit Phase 1 foundation, push `main` and `develop`, then start Phase 2 on `feature/project-foundation`.

---

## Day 2 — 2026-12-20 (Phase 2: Project Foundation)
- **Completed:**
  - Branched `feature/project-foundation` from `develop` (note: remote `origin` now connected to `https://github.com/abhiynar2804/Credex.git`).
  - Scaffolded Next.js 16 (App Router, Turbopack), React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS v4, ESLint 9 flat config, and Vitest 5.
  - Built TokenTrim B2B SaaS visual foundation: `globals.css` design tokens, `Inter` + `JetBrains Mono` typography, UI primitives (`Button`, `Input`, `Card`, `Badge`), layout components (`Navbar` with mobile menu, `Footer`, `PageContainer`), clean foundation `/` page, `/analyzer` placeholder, and `not-found.tsx`.
  - Created `prisma/schema.prisma` (Prisma v6) matching `plan/DATABASE_DESIGN.md` (`Report`, `WorkloadLine`, `Lead`, `PriceAlert`, `AiUsageDaily`); validated schema and generated Prisma Client (`v6.19.3`).
  - Implemented `src/lib/db/prisma.ts` singleton and `src/lib/db/report-queries.ts` explicit `select` allowlist (structurally stripping all PII).
  - Created `src/config/app.ts`, shared TypeScript interfaces (`src/types/*`), and Zod v4 validation schemas (`src/lib/validation/*`).
  - Verified: `prisma validate`, `prisma generate`, `npm run typecheck`, `npm run lint`, `npm run build`, dev server HTTP 200 smoke test (`/` and `/analyzer`), and secret scan (clean).
- **Pending:**
  - Neon PostgreSQL credentials (`DATABASE_URL`, `DIRECT_URL`) to run the first live migration (`npm run prisma:migrate:dev`).
  - Confirm GitHub repository name (`Credex` vs. `llm-cost-optimizer`).
  - Approval to proceed to Phase 3 (`feature/workload-input` & `feature/ai-intake`).
- **Blockers:**
  - No `.env` / Neon DB credentials present yet (expected at this stage; schema & client are fully validated and ready).
- **Next Steps:**
  - Review Phase 2 foundation on `feature/project-foundation`, merge into `develop` when approved, and begin Phase 3.

---

## Day 2 (cont.) — 2026-12-20 (Phase 3: Workload Input & AI Intake)
- **Completed:**
  - Merged `feature/project-foundation` into `develop`, pushed `develop`, and branched `feature/workload-input`.
  - Verified current official model IDs across all 6 required providers via live web docs (18 models: flagship, mid-tier, smallest each) in `src/lib/pricing/models.ts` + sample stack defaults in `src/lib/pricing/defaults.ts`.
  - Installed `@google/genai`, `@upstash/redis`, and `@upstash/ratelimit`.
  - Built accessible UI primitives (`Label`, `Textarea`, `Select`, `Slider`).
  - Built `/analyzer` multi-line workload form with cascading Provider/Model dropdowns, task types, quality requirements, caching/batch sliders, duplicate/remove/sample-stack controls, and hydration-safe `localStorage` persistence (`usePersistedWorkloads`).
  - Implemented `POST /api/intake` with server-side Gemini structured JSON output, strict Zod v4 validation, catalog alias normalization (fixing a real bug caught by our unit test where `"turbo"` in `gpt-4-turbo-preview` mapped to mid-tier instead of flagship), Upstash Redis IP rate limiting, hard `$5/day` atomic spend cap (with process-local dev fallback), timeout handling, and graceful manual fallback.
  - Built editable review step in `PlainEnglishIntake` showing amber `"Inferred"` badges that clear when users edit a field, plus confidence notes and warnings.
  - Added 10 Vitest unit tests (`tests/validation/ai-intake.test.ts`) and documented exact system prompt & schema in `PROMPTS.md`.
- **Pending:**
  - Phase 4: verified per-token pricing tables (`PRICING_SOURCES.md`), benchmark-backed tiers (`MODEL_TIERS.md`), deterministic cost engine modules, and ≥5 cost-engine tests (incl. no double-counting).
  - Live test of `POST /api/intake` once `GEMINI_API_KEY` is added to `.env`.
- **Next Steps:**
  - Merge `feature/workload-input` into `develop`, push to GitHub, and await go-ahead for Phase 4.

---

## Day 3 — 2026-12-21 (Phase 4: Verified Pricing & Deterministic Cost Engine)
- **Completed:**
  - Branched `feature/cost-engine` from `develop` (synced with `origin/develop`).
  - Audited all 18 models across official provider pricing pages (`checked 2026-12-21`). Caught and fixed 3 real catalog issues:
    1. Replaced retired Google `gemini-3-pro-preview` (shut down `2026-03-09`) with active `gemini-3.1-pro-preview`.
    2. Updated DeepSeek `deepseek-v4-flash` → canonical `deepseek-flash` (marked `deepseek-chat` as `legacy_alias`).
    3. Updated Together AI Maverick to exact FP8 serverless SKU `Llama-4-Maverick-17B-128E-Instruct-FP8`.
  - Documented honest limitations: DeepSeek uses conservative Peak rates + `batchDiscountPct: null` (no async Batch API); Together AI Llama sets `cacheReadPer1M: null` and `batchDiscountPct: null` where unverified per SKU; Gemini 3.8 Flash flags its expiring intro rate (`2026-12-31`).
  - Created `src/lib/pricing/catalog.ts` (decoupled from math), `PRICING_SOURCES.md`, and `MODEL_TIERS.md` (public benchmarks + explicit subjective judgments).
  - Implemented modular deterministic cost engine under `src/lib/cost-engine/` (`current-cost.ts`, `downgrade.ts`, `routing.ts`, `prompt-caching.ts`, `batch-pricing.ts`, `committed-capacity.ts`, `alternatives.ts`, `orchestrator.ts`) with full `LeverStepTrace` exposing spend before, eligible spend, savings, spend after, assumptions, and limitations.
  - Implemented `POST /api/analyze` (Zod-validated, server-side recomputed, handles unsupported/retired models gracefully, zero AI calls).
  - Wrote 13 hand-calculated Vitest tests (`tests/cost-engine/cost-engine.test.ts`), including a complete 5-step zero-double-counting waterfall proof that caught & fixed a $0.03 rounding mismatch between `annualSavingsUsd` and `12 × monthlySavingsUsd`.
  - Created `TESTS.md` documenting all 23 passing tests.
- **Pending:**
  - Phase 5: Landing page polish + Results Dashboard wired to live deterministic engine (KPI hero, per-line cards, top-3 comparison table, Recharts savings lever chart, >$1,000/mo Meterline CTA, <$50/mo honest state).
- **Next Steps:**
  - Run full verification suite + API smoke test, merge `feature/cost-engine` into `develop`, push to GitHub, and await Phase 5 approval.

---

## Day 4 — 2026-12-22 (Phase 4 Audit Fixes & Phase 5: Landing Page + Results Dashboard)
- **Completed:**
  - Finished targeted Phase 4 audit fixes (`minCachePrefixTokens` guard + post-cache/post-batch model ranking in Step 1) and merged `chore/cost-engine-audit` into `develop`.
  - Branched `feature/results-dashboard` from `develop` and installed `recharts`.
  - Created `LANDING_COPY.md` (7-word hero headline, 23-word subheadline, primary CTA, explicitly labeled mocked social proof, 5 real FAQs) and built the full `/` landing page (`src/app/page.tsx`).
  - Built Results Dashboard components (`SavingsHero`, `ThresholdBanner`, `LeverContributionChart`, `PerLineBreakdown`, `TopAlternativesTable`, `AssumptionsDisclosure`, `ResultsDashboard`) and wired live deterministic calculations into `/analyzer` (`AnalyzerWorkspace`).
- **Pending:**
  - Phase 6: Lead capture (`POST /api/reports`, `POST /api/alerts`), Neon DB migration, Resend transactional email, Upstash rate limit on lead forms, public `/report/[slug]` page (PII-stripped), and dynamic Open Graph image.
- **Next Steps:**
  - Verify `test`, `typecheck`, `lint`, `build`, and live `/` + `/analyzer` HTTP smoke test, then merge `feature/results-dashboard` into `develop` and push.
