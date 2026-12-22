# TokenTrim — LLM Cost Optimizer (for Meterline)

**TokenTrim** is a free, zero-login web application that helps engineering leaders, founders, and developers audit their monthly LLM API spend in under two minutes. It turns plain-English or structured workload descriptions into deterministic, double-count-free savings breakdowns across model downgrades, prompt caching, batch pricing, smart routing, and Meterline's committed-capacity discount — complete with shareable public reports.

- **Live Deployment:** `[TBD — Vercel deployment URL]`
- **Demo Video:** `[TBD — Demo video link]`

> **Status:** Phase 5 complete (polished B2B SaaS landing page, `LANDING_COPY.md`, live Results Dashboard wired to the deterministic cost engine, Recharts lever contribution chart, per-line breakdown with expandable waterfall audit trace, top-3 alternatives comparison, and `>$1,000/mo` / `<$50/mo` conditional banners). Next: Phase 6 (lead capture, Resend emails, & shareable public reports).

---

## The Problem

Most teams building on LLM APIs pick a frontier model at launch and never revisit it. Classification, extraction, and summarization jobs stay pinned to expensive frontier models; repeated system prompts are never cached; overnight batch jobs pay real-time synchronous rates. Nobody on the team has time to maintain a spreadsheet tracking 18+ models across 6+ providers with real cache write/read math and interacting optimization levers.

TokenTrim answers one question honestly: **how much can you actually save without hurting quality?** If your stack is already efficient (under $50/month in savings), it says so instead of inventing numbers.

---

## Main Features

1. **Multi-Provider Workload Input** — Supports 6+ provider categories (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight models such as Llama via Groq/Together) with flagship, mid-tier, and smallest models each. Supports multiple workload lines, task types, quality requirements, repeated prefix %, batch-eligible %, and `localStorage` persistence.
2. **Plain-English AI Intake** — Describe your stack in natural language. Google Gemini (server-side only) extracts structured JSON validated by Zod, flags every inferred field, and presents an editable review step before any math runs. Falls back cleanly to the manual form if AI fails, times out, or is disabled.
3. **Deterministic Cost Engine** — Zero AI in the math. Computes current spend, model downgrade, smart routing, prompt caching, batch pricing, and Meterline committed capacity (flat 20% off list price) in a documented sequential waterfall that prevents double-counting.
4. **Results Dashboard** — Headline monthly/annual savings, per-line breakdown with one-sentence rationales, top-3 model comparisons per line, Recharts savings contribution chart, high-savings Meterline CTA (>$1,000/mo), and honest efficient-stack notice (<$50/mo).
5. **Lead Capture & Abuse Protection** — Optional post-result email save (with company, role, spend band) stored in Neon PostgreSQL via Prisma, transactional report email via Resend, Upstash Redis IP rate limiting, max input lengths, and a hard **$5/day** AI spend cap.
6. **Shareable Public Reports** — Unique `/report/[slug]` URLs that strip private lead fields (`email`, `companyName`), paired with dynamically generated Open Graph images and Twitter/X card metadata.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 16 (App Router), React 19, TypeScript (`strict: true`) |
| Styling & UI | Tailwind CSS v4, shadcn/ui conventions (Radix Slot + CVA), Lucide React |
| Forms & Validation | Zod v4 (React Hook Form added in Phase 3) |
| Charts | Recharts (added in Phase 5) |
| Backend | Next.js Route Handlers (server-side business logic) |
| Database & ORM | PostgreSQL (Neon), Prisma ORM v6 |
| AI Integration | Google Gemini API (server-side only, structured JSON — Phase 3) |
| Email | Resend (Phase 6) |
| Rate Limiting & Spend Cap | Upstash Redis (Phase 3 / 6) |
| Testing | Vitest v5 |
| CI/CD & Hosting | GitHub Actions, Vercel |

---

## Screenshots

> Screenshots will be captured from the live deployed application in Phase 7/8.

| Screen | Preview |
| :--- | :--- |
| Landing Page | `[Placeholder: public/images/landing.png]` |
| Workload Input & AI Intake | `[Placeholder: public/images/analyzer-intake.png]` |
| Results Dashboard & Chart | `[Placeholder: public/images/results-dashboard.png]` |
| Shareable Public Report & OG Card | `[Placeholder: public/images/public-report.png]` |

---

## Architecture Overview

```text
Visitor (no login)
   │
   ├─► Manual Form (persisted in localStorage) ────────────────────┐
   │                                                               ▼
   └─► Plain-English Box ──► POST /api/intake ──► Editable Review Step
                              (IP rate limit       (shows "Inferred" badges)
                               + $5/day cap                        │
                               + Gemini JSON                       ▼
                               + Zod validate)        Deterministic Cost Engine
                                                      (pure TS, verified pricing,
                                                       waterfall order:
                                                       downgrade → routing →
                                                       caching → batch → 20% cap)
                                                                   │
                                                                   ▼
                                                      Results Dashboard (instant)
                                                                   │
                                                        (Optional save via email)
                                                                   ▼
                                                      POST /api/reports
                                                      (server recomputes math,
                                                       writes Neon DB via Prisma,
                                                       sends Resend email)
                                                                   │
                                                                   ▼
                                                      /report/[slug] + OG Image
                                                      (PII stripped)
```

Full diagrams and scaling notes will live in `ARCHITECTURE.md` (Phase 8).

---

## Project Folder Structure

```text
llm-cost-optimizer/
├── plan/                     # Project overview, checklist, roadmap, design docs
├── public/images/            # Screenshots & static assets
├── prisma/schema.prisma      # Relational DB schema (Neon PostgreSQL)
├── src/
│   ├── app/                  # App Router pages, layouts, /analyzer, /report, /api
│   ├── components/           # ui/, forms/, dashboard/, charts/, layout/
│   ├── lib/                  # ai/, db/, validation/, pricing/, cost-engine/,
│   │                         # recommendations/, rate-limit/, email/
│   ├── types/                # Shared TypeScript interfaces
│   ├── hooks/                # Reusable React hooks
│   └── config/               # App constants & configuration
├── tests/                    # cost-engine/, validation/, integration/
├── .github/workflows/ci.yml  # ESLint, type-check, and Vitest CI pipeline
├── .env.example              # Environment variable template (no real secrets)
├── README.md                 # This file
└── [root assignment docs]    # ARCHITECTURE, BUILD_LOG, RETRO, TESTS, PRICING_SOURCES,
                              # MODEL_TIERS, PROMPTS, GTM, UNIT_ECONOMICS,
                              # CUSTOMER_CONVERSATIONS, LANDING_COPY, METRICS
```

---

## Prerequisites

- **Node.js** `>= 20.x` (tested on `v24.19.0`)
- **npm** `>= 10.x`
- **Git** `>= 2.40`
- External service accounts (free tiers sufficient):
  - **Neon** (PostgreSQL database)
  - **Google AI Studio** (Gemini API key)
  - **Resend** (transactional emails)
  - **Upstash Redis** (rate limiting & daily AI spend cap)
  - **Vercel** (production deployment)

---

## Quick Start (Local Installation)

> *Note: Application scaffold (`package.json`, `prisma/schema.prisma`, UI foundation, shared types, and Zod schemas) is set up in Phase 2. Feature routes arrive in Phases 3–6.*

```bash
git clone https://github.com/<your-username>/llm-cost-optimizer.git
cd llm-cost-optimizer
npm install
cp .env.example .env
```

### Environment Variables

Fill in `.env` using `.env.example` as a guide. Never commit `.env` or real secrets.

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | Neon pooled PostgreSQL connection string |
| `DIRECT_URL` | Yes | Neon direct connection string for Prisma migrations |
| `GEMINI_API_KEY` | Optional* | Server-side Google Gemini API key (*app falls back to manual form if omitted) |
| `GEMINI_MODEL` | Optional | Gemini model ID for intake parsing (defaults to Flash-tier) |
| `DAILY_AI_SPEND_CAP_USD` | Optional | Hard daily cap in USD (defaults to `5.00`, clamped ≤ `5.00`) |
| `UPSTASH_REDIS_REST_URL` | Yes (prod) | Upstash Redis REST endpoint for rate limiting & spend cap |
| `UPSTASH_REDIS_REST_TOKEN` | Yes (prod) | Upstash Redis REST token |
| `RESEND_API_KEY` | Yes (email) | Resend API key for sending report links |
| `RESEND_FROM_EMAIL` | Yes (email) | Verified sender address (e.g., `reports@yourdomain.com`) |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical base URL (e.g., `http://localhost:3000` locally) |

### Database Setup & Prisma Migrations

```bash
npx prisma generate
npx prisma migrate dev --name init
```

For production deployments:

```bash
npx prisma migrate deploy
```

### Start Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Linting, Type-Checking, and Tests

```bash
npm run lint
npm run typecheck
npm run test
```

Prisma commands:

```bash
npm run prisma:validate
npm run prisma:generate
npm run prisma:migrate:dev
```

---

## Production Build

```bash
npm run build
npm run start
```

---

## Deployment (Vercel)

1. Push the `main` branch to GitHub.
2. Import the `llm-cost-optimizer` repository in [Vercel](https://vercel.com/new).
3. Add all environment variables from `.env.example` in Vercel Project Settings (Production & Preview).
4. Set `NEXT_PUBLIC_APP_URL` to your deployed Vercel URL.
5. Run `npx prisma migrate deploy` against the production Neon database (or configure it in your release step).
6. Deploy and verify Lighthouse mobile scores (`Performance >= 85`, `Accessibility >= 90`, `Best Practices >= 90`).

---

## API Overview

| Method & Path | Purpose | Protection |
| :--- | :--- | :--- |
| `POST /api/intake` | Parse plain-English workload via Gemini → Zod-validated lines | IP rate limit, 2,000-char max, $5/day cap |
| `POST /api/analyze` | Run deterministic cost engine (no persistence) | Zod validation, max 15 lines |
| `POST /api/reports` | Recompute server-side, save report + lead, send Resend email | IP rate limit, Zod validation |
| `GET /api/reports/[slug]` | Fetch public report (strips `email`, `companyName`, `role`, `spendBand`) | Explicit field allowlist |
| `POST /api/alerts` | Subscribe to price-drop alerts for already-efficient stacks | IP rate limit, Zod validation |
| `GET /report/[slug]/opengraph-image` | Dynamic 1200×630 PNG savings preview | Public, zero PII |

See [`plan/API_DESIGN.md`](./plan/API_DESIGN.md) for full request/response schemas.

---

## Security Considerations

- **No client-side secrets:** Gemini, Resend, Neon, and Upstash credentials are used strictly in server-side Route Handlers and server modules.
- **No PII in public URLs:** Public report queries use an explicit Prisma `select` allowlist so `email`, `companyName`, `role`, and `monthlySpendBand` are never returned or embedded in OG images.
- **Server-side recomputation:** Saved reports never trust dollar figures posted by the browser; `/api/reports` always recomputes totals from verified pricing tables.
- **Bounded AI spend ($5/day max):** Upstash Redis tracks atomic daily estimated USD spend with a hard ceiling of `$5.00`, paired with strict input/output token limits and a timeout.
- **Rate limiting:** Per-IP sliding window limits on both AI intake and lead/alert submission endpoints.

---

## Decisions (5 Key Trade-Offs)

1. **Next.js App Router (Full-Stack) over separate Frontend + Express API**
   - *Why:* Zero CORS overhead, native server-side secrets isolation via Route Handlers, built-in `next/og` dynamic Open Graph images, and instant Vercel deployment.
   - *Trade-off:* Coupled to Next.js serverless execution limits (acceptable for fast intake calls and pure cost math; heavier cron jobs would move out later).
2. **Deterministic TypeScript Cost Engine over LLM-based Recommendations**
   - *Why:* Financial estimates must be exact, auditable, reproducible, and free of hallucinations. Engineers immediately distrust AI-invented dollar savings.
   - *Trade-off:* Adding new pricing rules (like multi-tier caching TTLs) requires writing explicit code and tests instead of tweaking a prompt.
3. **Waterfall Optimization Order over Independent Lever Savings**
   - *Why:* Summing standalone caching + downgrade + batch percentages double-counts savings and inflates totals beyond reality. Applying `downgrade → routing → caching → batch` (then a separate 20% Meterline committed-capacity layer) keeps math mathematically honest.
   - *Trade-off:* Some individual levers (like caching) display smaller dollar figures than standalone calculators, which can look less flashy but builds far more credibility.
4. **Google Gemini API (Flash-tier) for Intake Only + Mandatory Editable Review Step**
   - *Why:* Natural-language intake removes the hardest UX friction (guessing token counts), while Flash-tier pricing keeps cost well under the $5/day cap and keeps latency low. Requiring user review prevents silent extraction errors from poisoning the report.
   - *Trade-off:* Adds one extra click before seeing numbers, mitigated by fast one-click editing and a "Load sample stack" shortcut.
5. **Upstash Redis Atomic Spend Guard over DB-only Rate Limiting**
   - *Why:* Serverless functions share no in-memory state; an atomic Redis counter enforces both per-IP rate limits and the global $5/day LLM budget reliably with sub-10ms overhead before any Gemini token is spent.
   - *Trade-off:* Introduces one extra managed service dependency, mitigated by graceful degradation and documented setup.

---

## Known Limitations

- Initial planning phase — application code, verified pricing data, and CI are not yet built.
- Pricing data represents a dated snapshot (`PRICING_SOURCES.md`), not live API polling.
- Routing splits are task-type heuristics rather than measured traces from the user's actual production prompts.
- Prompt caching assumes a simplified amortized hit-rate model rather than per-minute request burst simulation.

---

## Future Improvements

- Live spot-check (run one prompt side-by-side on current vs. recommended model, strictly capped).
- OpenAI / Anthropic CSV usage import.
- Automated price-change email alerts when provider pricing tables update.
- Embeddable `<script>` savings widget for blog posts and documentation.
