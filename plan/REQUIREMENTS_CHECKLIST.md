# Requirements Checklist — Meterline LLM Cost Optimizer

Every requirement extracted from the 8-page assignment PDF (`Round 1 | Meterline | 6-day take-home`).  
Status legend: `[ ]` Pending · `[~]` In Progress · `[x]` Done

---

## 1. Mandatory Frontend
- [x] Product has a distinct, memorable name (working name: **TokenTrim**)
- [x] No login required; email is asked **only after** results are shown (architectural foundation)
- [x] Landing page (`/`): cold-visitor friendly, clear value proposition, primary CTA to analyzer, mocked social proof labeled mocked, 5-question FAQ
- [x] Workload input form supports **multiple workload lines** (add/remove/duplicate lines)
- [x] Supports **at least 6 providers**: OpenAI, Anthropic, Google (Gemini), Mistral, DeepSeek, and ≥1 hosted open-weight provider (Meta Llama via Together AI)
- [x] Each provider includes **flagship**, **mid-tier**, and **smallest** model (18 verified models total)
- [x] Each workload line collects:
  - [x] Current provider and model
  - [x] Requests per month
  - [x] Average input tokens per request
  - [x] Average output tokens per request
  - [x] Task type (`chat`, `classification/extraction`, `summarisation`, `code generation`, `RAG/Q&A`, `agentic/multi-step`)
  - [x] Quality requirement (`must stay frontier`, `good enough is fine`, `cheapest that works`)
  - [x] Repeated input prefix % (system prompt / shared context for caching math)
  - [x] Batch-eligible traffic % (requests that can wait up to 24 hours)
- [x] Form state persists across page reloads (`localStorage`)
- [x] Plain-English intake textarea with example placeholder
- [x] Review & edit extracted workload fields **before** cost calculation
- [x] Clearly badge/mark which values were **inferred** by AI vs. stated by user
- [x] Clear fallback message and usable manual form when AI fails, times out, or is disabled
- [x] Results dashboard displays:
  - [x] Big, clear headline numbers: current monthly spend, optimized monthly spend, monthly savings, annual savings
  - [x] Per-line breakdown: current model & cost → recommended change → savings + 1-sentence reason
  - [x] Comparison of top 3 model options per line (price, quality tier, trade-off)
  - [x] Chart showing savings contribution by lever (downgrade, caching, batch, routing; committed capacity clearly distinguished)
  - [x] Conditional banner for **savings > $1,000/month**: prominently surface Meterline call/capacity CTA
  - [x] Conditional state for **savings < $50/month** or already efficient: honest message (no invented savings) + "tell me when prices drop for my stack" signup (signup form wires to `/api/alerts` in Phase 6)
- [ ] Shareable report page (`/report/[slug]`): clean public view, copy-link / share controls
- [x] Built without website builders or prebuilt dashboard templates (custom UI with Tailwind v4 + shadcn/ui conventions + Lucide + Recharts)
- [x] Responsive mobile + desktop layouts
- [ ] Lighthouse mobile scores on deployed URL:
  - [ ] Performance ≥ 85
  - [ ] Accessibility ≥ 90
  - [ ] Best Practices ≥ 90

## 2. Mandatory Backend
- [~] Next.js Route Handlers with server-side validation (Zod) and typed responses (`POST /api/intake` complete; remaining routes in Phases 4–6)
- [x] `POST /api/intake` — server-side plain-English parsing with Gemini API
- [x] `POST /api/analyze` — deterministic cost calculation endpoint (recomputes server-side, Zod-validated, zero AI)
- [ ] `POST /api/reports` — create/save report + lead capture (PostgreSQL + Resend email)
- [ ] `GET /api/reports/[slug]` — public report payload **with email & company name stripped**
- [ ] `POST /api/alerts` — price-drop alert signup for efficient/<$50 stacks (or unified lead record with `intent` field)
- [ ] `GET /api/og/[slug]` (or `opengraph-image.tsx`) — dynamic OG image showing savings figure
- [ ] Twitter/X card meta tags (`summary_large_image`) on `/report/[slug]`
- [ ] Transactional email sent via Resend containing the shareable report URL
- [ ] Graceful error handling across all routes (no leaked stack traces or secrets)

## 3. AI Functionality (Strict Scope)
- [x] Google Gemini API called **only** on the server
- [x] Used **only** for plain-English workload intake (never for cost math or recommendations)
- [x] Structured JSON output requested from Gemini (`responseMimeType: 'application/json'` + `responseJsonSchema`)
- [x] Output validated with Zod schema in code
- [x] Marks inferred fields explicitly
- [x] Handles timeout, invalid JSON, schema failure, rate limit, and daily cap hit gracefully
- [x] Tool remains 100% functional if AI is turned off / `GEMINI_API_KEY` is absent or capped
- [x] Hard daily spend cap enforced (**max $5/day** on LLM key) — documented behavior when hit
- [~] Full prompt(s), output schema, rationale, and failed attempts documented in `PROMPTS.md` (v1.0 documented; live Gemini test iteration pending key)

## 4. Cost Calculations (Deterministic Engine)
- [x] Pricing data stored separately from calculation logic (`src/lib/pricing/catalog.ts`)
- [x] Each price traced to official pricing page URL and verification date (`PRICING_SOURCES.md`, `2026-12-21`)
- [x] Current monthly cost computed from published per-token prices (incl. long-context tiers)
- [x] Model downgrade lever: cheapest model meeting quality tier for task type
- [x] Prompt caching lever: uses each provider's real cache write/read pricing (80% hit / 20% write amortization + negative-ROI check)
- [x] Batch pricing lever: applies provider's real batch discount only to batch-eligible % (respects unsupported providers & stacking rules)
- [x] Smart routing lever: splits easy requests to small model, rest stay on selected model (assumed split & rationale explicitly stated; 0% on `must_stay_frontier`)
- [x] Committed capacity lever: flat **20% off list price** on top, explicitly disclosed as Meterline's hypothetical commercial assumption
- [x] **No double-counting**: levers applied in documented, deterministic sequential order (`downgrade → routing → caching → batch → 20% committed capacity`) with full `LeverStepTrace`
- [x] Handles edge cases: 0 tokens, 0% prefix, 100% batch, unsupported caching/batch providers (DeepSeek, Together AI), already-optimal model, tiny savings (<$50/mo)
- [x] Quality tiers backed by public benchmarks/leaderboards/provider docs in `MODEL_TIERS.md` (with subjective judgments clearly labeled)

## 5. Database and Security
- [~] Neon PostgreSQL + Prisma ORM with relational schema & migrations (`schema.prisma` validated + client generated; live DB connection & first migration pending Neon credentials)
- [ ] Stores reports (public slug, workloads snapshot, cost summary snapshot, pricing version date)
- [ ] Stores leads (email, optional company, role, monthly spend band, linked report, consent/intent)
- [ ] Stores daily AI usage / estimated spend tracker (or Redis atomic counter + DB audit log)
- [x] Public report queries strip `email` and `companyName` completely (`src/lib/db/report-queries.ts` explicit `select` allowlist — integration test added in Phase 6)
- [~] IP-based rate limiting via Upstash Redis on **both** `/api/intake` and lead capture (`/api/reports`, `/api/alerts`) (`/api/intake` complete; lead capture/alerts in Phase 6)
- [x] Maximum input length enforced client-side and server-side
- [x] No secrets, API keys, or credentials committed to repo or exposed in client bundle (verified via Phase 2 scan)
- [x] `.env.example` documents all required variables without real values
- [x] `.gitignore` excludes `.env`, `.env.local`, build artifacts, `node_modules`

## 6. Engineering and Testing
- [x] TypeScript strict mode enabled (`"strict": true`)
- [~] ESLint + TypeScript check + Vitest all pass (ESLint & `tsc --noEmit` passing; Vitest configured, tests written in Phases 3–6)
- [x] **Minimum 8 automated tests** total (23 passing across 2 files):
  - [x] ≥5 cost-engine tests (13 passing in `tests/cost-engine/cost-engine.test.ts`)
  - [x] ≥1 test proving optimization levers are NOT double-counted (hand-calculated 5-step waterfall proof)
  - [x] ≥2 AI intake output validation tests (Zod schema + normalization + cap/rate-limit tests — 10 tests passing)
- [ ] `.github/workflows/ci.yml` runs lint, type-check, and tests on every push to `main` (green check on latest commit)
- [x] Working production build (`npm run build`)
- [ ] Deployed live URL (Vercel) reachable publicly
- [ ] Git hygiene:
  - [~] Public GitHub repo named `llm-cost-optimizer` (remote currently points to `https://github.com/abhiynar2804/Credex.git` — rename on GitHub or confirm if intentional)
  - [x] Branches: `main`, `develop`, `feature/*` (`feature/project-foundation` active)
  - [x] Conventional Commits with meaningful messages
  - [ ] Commits on **at least 5 distinct calendar days** within the 6-day window

## 7. Required Root Documentation Deliverables (Exact Filenames)
- [ ] `README.md` (2–3 sentence pitch, 3+ screenshots, demo video link, quick start, env vars, 5 trade-offs "Decisions" section, live URL)
- [ ] `ARCHITECTURE.md` (Mermaid/ASCII diagram, data flow, stack choice justification, LLM cost/latency bounding, 10k reports/day scaling plan)
- [ ] `BUILD_LOG.md` (all 6 days, exact format `## Day X — YYYY-MM-DD`, Hours worked, Shipped today, Learned, Stuck on, Tomorrow; honest entries)
- [ ] `RETRO.md` (5 questions, 150–400 words each, incl. 1–10 self-ratings with 1-sentence justification each)
- [x] `TESTS.md` (every automated test: file name, coverage, how to run — 23 tests)
- [x] `PRICING_SOURCES.md` (exact format per provider, official URLs, `checked 2026-12-21`)
- [x] `MODEL_TIERS.md` (quality tiers per task type, benchmark/doc sources, explicit judgment notes)
- [~] `PROMPTS.md` (full prompts, output schema, rationale complete; live Gemini edge-case log pending real key test)
- [ ] `.github/workflows/ci.yml`

## 8. Entrepreneurial Deliverables (25/100 rubric points — exact filenames & word counts)
- [ ] `GTM.md` (300–700 words: exact target persona + stage, trigger moment, specific communities/newsletters/Discords/X lists, concrete 0-budget first 100 users in 30 days, Meterline-only channel, week-1 success metrics)
- [ ] `UNIT_ECONOMICS.md` (300–700 words: LTV with margin & contract size assumptions, CAC per channel, conversion funnel report → call → customer, math for $1M ARR in 18 months)
- [ ] `CUSTOMER_CONVERSATIONS.md` (3 **REAL** interviews, 150–300 words each: name/initials, role, stage, monthly LLM spend, 3+ direct quotes, most surprising finding, product change triggered)
- [x] `LANDING_COPY.md` (hero headline ≤10 words, subheadline ≤25 words, primary CTA, social proof labeled as mocked, 5 real FAQs incl. "Is my data stored?" and "How accurate is this?")
- [ ] `METRICS.md` (200–500 words: North Star metric + why, 3 input metrics, what to instrument first, pivot threshold; NOT DAU)

## 9. Bonus Features (Only AFTER MVP works end to end)
- [ ] Live spot-check (1 prompt comparing current vs. recommended model, tightly capped)
- [ ] CSV usage import (OpenAI / Anthropic console export)
- [ ] Price-change alert job
- [ ] Embeddable `<script>` widget
- [ ] Launch post / X thread
