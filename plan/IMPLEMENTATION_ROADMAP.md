# Six-Day Implementation Roadmap

Aligned with the 6-day assignment window and the PDF requirement for **commits on at least 5 distinct calendar days** plus **6 daily entries in `BUILD_LOG.md`**.

> **Important Note on Dates:** Replace `Day X` dates in `BUILD_LOG.md` with the exact real calendar dates you work on each day so git commits and `BUILD_LOG.md` match honestly.

---

## Day 1 — Foundation, Planning & Core Schema
- **Phase Mapping:** Phase 1 & start of Phase 2
- **Tasks:**
  - Inspect environment, initialize Git + GitHub public repo (`llm-cost-optimizer`), configure `main` / `develop` branches.
  - Create `plan/` documentation suite, `README.md`, `.env.example`, `.gitignore`.
  - Initialize Next.js (App Router, TypeScript strict, Tailwind CSS), install minimal dependencies (`zod`, `lucide-react`, `recharts`, `react-hook-form`, `@hookform/resolvers`, `prisma`, `@prisma/client`, `@google/genai`, `@upstash/redis`, `@upstash/ratelimit`, `resend`, `vitest`).
  - Configure shadcn/ui primitives (button, card, input, select, slider, badge, textarea, dialog, tabs, tooltip).
  - Define Prisma schema (`Report`, `WorkloadLineRecord`, `Lead`, `AiUsageDaily`) and shared TypeScript types & Zod schemas.
- **Expected Outcome:** Running Next.js shell, clean folder structure, database schema ready, initial docs committed to `develop` & `main`.
- **Dependencies:** Node.js, Neon database URL (for migration).
- **Files:** `plan/*`, `README.md`, `.env.example`, `.gitignore`, `package.json`, `tsconfig.json`, `prisma/schema.prisma`, `src/types/*`, `src/lib/validation/*`, `src/lib/db/*`.
- **Testing:** Initial `npm run lint`, `npx tsc --noEmit`, schema validation check.
- **Definition of Done:** Project boots cleanly, Prisma schema validates, repo pushed with branch strategy active.

---

## Day 2 — Verified Pricing Data, Model Catalog & Deterministic Cost Engine
- **Phase Mapping:** Phase 4 (front-loaded so UI binds to real types & math)
- **Tasks:**
  - Research and verify official pricing pages for all 6+ providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, hosted Llama via Groq or Together — flagship, mid-tier, smallest each = 18+ models).
  - Record every URL and check date in `PRICING_SOURCES.md`.
  - Research public benchmarks/docs to classify quality tiers per task type in `MODEL_TIERS.md`.
  - Implement pure deterministic engine modules under `src/lib/cost-engine/`:
    - `current-cost.ts`
    - `downgrade.ts`
    - `prompt-caching.ts`
    - `batch-pricing.ts`
    - `routing.ts`
    - `committed-capacity.ts`
    - `orchestrator.ts` (strict non-double-counting pipeline + top-3 alternatives generator)
  - Write ≥6 Vitest unit tests covering baseline math, caching break-even, batch limits, routing splits, zero/already-optimal edge cases, and **proof of no double-counting**.
- **Expected Outcome:** Rock-solid, audited, tested cost engine with verified pricing citations.
- **Dependencies:** Web verification of official provider pricing and benchmark URLs.
- **Files:** `src/lib/pricing/*`, `src/lib/cost-engine/*`, `src/lib/recommendations/*`, `tests/cost-engine/*`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`.
- **Testing:** `npx vitest run tests/cost-engine` (all passing).
- **Definition of Done:** Engine returns deterministic, traceable savings breakdowns and passes all cost-engine tests.

---

## Day 3 — Workload Input Form & Plain-English AI Intake
- **Phase Mapping:** Phase 3
- **Tasks:**
  - Build multi-line manual workload form (`/analyzer`) with React Hook Form + Zod, provider/model cascading selects, task type, quality requirement, repeated prefix slider, batch-eligible slider, add/remove/duplicate line, `localStorage` persistence.
  - Implement `src/lib/ai/` Gemini integration (server-side only, structured JSON output, strict timeout e.g. 8s, max input length, daily $5 cap guard using Upstash Redis).
  - Implement `POST /api/intake` route handler with IP rate limit, input cap, spend cap, and graceful fallback payload.
  - Build review-and-edit confirmation step showing `"Inferred"` badges before calculating costs.
  - Write ≥2 Vitest tests for AI output Zod schema validation (valid payload, missing/malformed/out-of-range fields, fallback behavior).
  - Begin recording prompts & failed iterations in `PROMPTS.md`.
- **Expected Outcome:** Users can describe workloads in plain English OR manually, review/edit inferred fields, and survive AI outages seamlessly.
- **Dependencies:** `GEMINI_API_KEY`, Upstash Redis credentials (with graceful dev fallback documented).
- **Files:** `src/app/analyzer/*`, `src/components/forms/*`, `src/lib/ai/*`, `src/lib/rate-limit/*`, `src/app/api/intake/route.ts`, `tests/validation/*`, `PROMPTS.md`.
- **Testing:** Manual test with AI on, AI key invalid, timeout simulated; `npx vitest run tests/validation`.
- **Definition of Done:** Intake parses natural language cleanly, flags inferred fields, validates with Zod, and falls back to manual form gracefully.

---

## Day 4 — Landing Page & Results Dashboard
- **Phase Mapping:** Phase 5
- **Tasks:**
  - Build high-trust landing page (`/`) using crisp B2B SaaS visual hierarchy and copy aligned with `LANDING_COPY.md`.
  - Build results view (instant client-side/preview calculation using the deterministic engine before saving to DB):
    - Headline KPI cards (current monthly, optimized monthly, monthly savings, annual savings).
    - Per-line breakdown cards/table (`current → recommended → savings + 1-sentence reason`).
    - Top 3 alternative models comparison drawer/table per line (price, quality tier, trade-off).
    - Recharts savings contribution breakdown chart (downgrade, caching, batch, routing, + separate committed capacity note).
    - Lever order & assumptions disclosure panel (builds engineer trust).
    - Conditional >$1,000/month Meterline CTA banner and <$50/month honest efficient-stack banner.
  - Conduct accessibility pass (contrast, keyboard navigation, labels, ARIA, responsive layout).
- **Expected Outcome:** Polished, screenshot-worthy results experience with real interactive visualizations.
- **Dependencies:** Cost engine (Day 2), workload state (Day 3).
- **Files:** `src/app/page.tsx`, `src/components/dashboard/*`, `src/components/charts/*`, `src/components/layout/*`, `LANDING_COPY.md`.
- **Testing:** Responsive checks (375px mobile, 768px tablet, 1440px desktop), edge-case visuals (0 savings, $20/mo savings, $5,000/mo savings).
- **Definition of Done:** End-to-end flow from `/` → `/analyzer` → results works smoothly with no login.

---

## Day 5 — Lead Capture, Transactional Email, Shareable Reports & OG Images
- **Phase Mapping:** Phase 6
- **Tasks:**
  - Implement `POST /api/reports` (validates payload, persists report snapshot + lead record in Neon via Prisma, computes unique public `slug`, sends transactional email via Resend).
  - Implement `POST /api/alerts` (for <$50/mo efficient stacks wanting price-drop notifications).
  - Add Upstash Redis IP rate limiting to lead capture and alert endpoints.
  - Implement `GET /api/reports/[slug]` (strictly strips `email`, `companyName`, `role`, `spendBand` from response).
  - Build public shareable page `/report/[slug]` with dynamic `generateMetadata` (Open Graph + Twitter/X `summary_large_image` tags).
  - Build dynamic Open Graph image route (`src/app/report/[slug]/opengraph-image.tsx` using `next/og`) displaying savings figure cleanly.
  - Add copy-link and share-to-X actions.
  - Write integration test(s) confirming PII stripping on public report serialization.
- **Expected Outcome:** Complete growth loop: results → save via email → receive email → share rich public URL.
- **Dependencies:** Neon DB migrated, Resend API key & verified sender/test domain, Upstash Redis.
- **Files:** `src/app/api/reports/**`, `src/app/api/alerts/route.ts`, `src/app/report/[slug]/**`, `src/lib/email/*`, `src/lib/rate-limit/*`, `tests/integration/*`.
- **Testing:** Verify DB rows created, email delivered, public JSON contains zero PII, OG image renders cleanly.
- **Definition of Done:** All 6 MVP features work end-to-end against real backing services.

---

## Day 6 — CI/CD, Deployment, Lighthouse Audit & All Documentation
- **Phase Mapping:** Phase 7 & Phase 8
- **Tasks:**
  - Configure `.github/workflows/ci.yml` (ESLint, `tsc --noEmit`, `vitest run` on push to `main` and PRs).
  - Deploy `main` to Vercel; configure all production environment variables; run Prisma production migration.
  - Run Lighthouse mobile audit on live deployed URL; fix issues until Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90.
  - Capture 3+ live screenshots and record demo video link for `README.md`.
  - Complete and verify all 13 root Markdown files against exact PDF requirements & word counts:
    - `README.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `RETRO.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md` (with your 3 **real** interviews), `LANDING_COPY.md`, `METRICS.md`.
  - Run `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` to confirm ≥5 distinct days.
  - Verify CI is green on the final commit on `main`.
- **Expected Outcome:** Submission-ready public repo + live URL + green CI + complete documentation.
- **Dependencies:** Real customer interview notes from developer, Vercel deployment, screen captures.
- **Files:** `.github/workflows/ci.yml`, all 13 root `.md` files, `public/images/*`.
- **Testing:** Full CI pass, live end-to-end smoke test (intake → calculate → save → email → share → OG preview), Lighthouse mobile audit.
- **Definition of Done:** Every checkbox in `REQUIREMENTS_CHECKLIST.md` verified.
