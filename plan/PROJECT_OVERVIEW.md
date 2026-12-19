# Project Overview — TokenTrim (Meterline LLM Cost Optimizer)

> **Working Product Name:** **TokenTrim** (by Meterline)  
> *Note: Naming the product is part of the assignment evaluation. Alternatives to consider before launch: `BurnAudit`, `SpendLens`, `RouteWise`, `CutTokens`. You can confirm or rename before Phase 3.*

## 1. Product Vision

Build a free, zero-login, Product Hunt–ready web application that lets any engineer or founder audit their monthly LLM API spend in under two minutes, uncover verified savings across model downgrades, prompt caching, batch pricing, and smart routing, and share a crisp public savings report — while qualifying high-spend teams for Meterline's committed-use API capacity and routing gateway.

## 2. Problem Statement

Most teams shipping on LLM APIs pick a frontier model at launch and never revisit that decision:
- Simple classification, extraction, and summarization jobs still run on expensive frontier models.
- Repeated system prompts and shared RAG contexts are sent uncached at full input token rates.
- Async/nightly workloads (ticket tagging, batch evals, digests) pay synchronous real-time rates instead of 24-hour batch discounts.
- Nobody on the engineering team has time to maintain a spreadsheet comparing 18+ models across 6+ providers with real cache write/read math and non-overlapping optimization levers.

As a result, API bills silently compound while margins erode.

## 3. Target Audience

- **Primary:** Technical founders, CTOs, Staff/Senior Backend Engineers, and AI/ML Engineering Leads at seed-to-Series B SaaS or AI-native companies spending **$500–$25,000+/month** on LLM APIs.
- **Secondary:** Indie hackers and solo developers spending **$50–$500/month** who arrive cold from Hacker News, X/Twitter, or newsletters and want a fast sanity check (plus share the report if they save money).
- **ICP for Meterline sales:** Teams whose optimized savings exceed **$1,000/month** (meaning total spend is typically $2k–$5k+/month+ with real architectural inefficiencies).

## 4. Main Use Cases

1. **Cold Visitor Instant Audit:** Land from a tweet/HN post, paste a plain-English description of workloads (or fill the structured form), review extracted fields, and instantly see monthly & annual savings.
2. **Multi-Workload Stack Comparison:** Model a realistic stack (e.g., customer support chat + nightly ticket tagging + RAG search) across multiple providers and inspect the top 3 model alternatives per workload line.
3. **Architecture Lever Education:** Understand *which* lever saves the most (model downgrade vs. prompt caching vs. batch pricing vs. smart routing vs. Meterline 20% committed capacity) without double-counting.
4. **Honest Efficient-Stack Validation:** If savings are under $50/month, confirm the setup is already lean instead of inventing fake savings, and offer price-drop alerts.
5. **Save & Share Loop:** Enter email (only *after* seeing results) to save the report permanently, receive a transactional link via Resend, and share a privacy-safe public URL (`/report/[id]`) with a dynamic Open Graph savings card.

## 5. MVP Scope

### In Scope (All 6 Mandatory Features)
1. **Workload Input:** 6+ providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, hosted open-weight e.g. Llama via Groq/Together), flagship/mid-tier/smallest models each (≥18 models), multi-line workloads, task types, quality requirements, repeated prefix %, batch-eligible %, `localStorage` persistence.
2. **Plain-English AI Intake:** Google Gemini API (server-side only), structured JSON output, Zod validation, explicit `"inferred"` field badges, editable review step before calculation, graceful manual fallback, bounded cost (≤$5/day). This is the **only** LLM call in the MVP.
3. **Deterministic Cost Engine:** Separate pure TypeScript modules for current cost, model downgrade, prompt caching, batch pricing, smart routing, and Meterline committed capacity (flat 20% off list). Strict sequential lever ordering to prevent double-counting.
4. **Results Dashboard:** Headline KPIs, per-line breakdown with 1-sentence reason, top-3 model comparisons per line, lever contribution chart (Recharts), >$1,000/month Meterline CTA, <$50/month honest empty-savings state.
5. **Lead Capture & Abuse Protection:** Email + optional company, role, spend band stored in Neon PostgreSQL via Prisma; Resend transactional email; Upstash Redis IP rate limiting; max input length; hard $5/day AI spend cap.
6. **Shareable Public Reports:** Unique URL (`/report/[slug]`), PII stripped (no email/company), dynamic OG image (`next/og`) + Twitter/X card metadata, copy/share UX.

### Out of Scope for MVP (Post-MVP Bonus Candidates Only)
- Live spot-check (side-by-side prompt execution)
- OpenAI/Anthropic CSV usage import
- Automated price-change email alerts (schema ready, cron deferred)
- Embeddable `<script>` widget
- User authentication / accounts / saved workspace history

## 6. Key Success Criteria

- **Functional:** All 6 MVP features work end-to-end on a live Vercel URL with zero login friction.
- **Accuracy & Trust:** Every model price links to a verified official pricing URL and date; every quality tier links to a public benchmark/leaderboard/doc URL; zero double-counting proven by unit tests.
- **Engineering:** Strict TypeScript, ≥8 automated Vitest tests (≥5 cost engine incl. double-counting proof, ≥2 AI validation), green GitHub Actions CI on `main`, commits on ≥5 distinct calendar days.
- **Performance & Accessibility (Lighthouse Mobile):** Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90.
- **Cost & Security Safety:** Zero secrets in repo or client bundle; impossible for visitors to exceed $5/day on the Gemini API key.
- **Deliverables:** All 13 required root Markdown files + `.github/workflows/ci.yml` with exact filenames, zero fabricated customer interviews, pricing, or benchmarks.

## 7. Real-World Research & Inputs Required (Not Invented)

Before shipping Phases 4 and 8, the following items require verified real-world data:
1. **Current Official Model Pricing** (`PRICING_SOURCES.md` & `src/lib/pricing/`): Verify input, output, cache write, cache read, and batch pricing across all 6+ providers with official URLs and check dates.
2. **Quality Tier Benchmarks** (`MODEL_TIERS.md`): Verify public benchmarks (e.g., SWE-bench, MMLU-Pro, LiveBench, Chatbot Arena/LMArena, provider eval docs) for classifying flagship / mid-tier / smallest models per task type.
3. **3 Real Customer Conversations** (`CUSTOMER_CONVERSATIONS.md`): Conduct three real 10–15 minute interviews with developers/founders/leads who pay for LLM APIs (3+ direct quotes each). **Cannot be fabricated.**
4. **External Service Accounts & Keys:** Neon, Gemini API, Resend, Upstash Redis, Vercel, GitHub.
5. **Screenshots & Demo Video:** Captured after live deployment for `README.md`.
