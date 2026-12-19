# UI/UX Plan — TokenTrim (Meterline)

## 1. Visual Direction

- **Aesthetic:** Crisp, editorial B2B SaaS financial tool — inspired by Linear, Stripe Billing, and Vercel Analytics. Zero neon-gradient "AI dashboard" clichés.
- **Palette:**
  - Light canvas (`#FFFFFF` / `#F8FAFC`) with crisp 1px slate borders (`#E2E8F0`) for trustworthy readability and clean screenshots.
  - Primary ink: `#0F172A` (slate-900); secondary muted text: `#475569` (slate-600) for strong WCAG AA+ contrast (≥4.5:1).
  - Primary accent: Deep emerald/teal (`#047857` / `#059669`) reserved strictly for **verified savings** and primary CTAs.
  - Secondary accent: Indigo/slate (`#334155`) for Meterline committed-capacity separation.
  - Warning/amber (`#B45309`) only for `"Inferred by AI"` badges and fallback notices.
- **Typography:** `Inter` (UI + prose) with `tabular-nums` on every dollar amount, token count, and percentage, plus `JetBrains Mono` for model IDs/URLs where helpful.
- **Motion:** Subtle, functional transitions only (accordion/drawer expand, copy confirmation). Zero distracting animations that hurt Lighthouse Performance.

## 2. Information Architecture & Routes

| Route | Purpose | Key Elements |
| :--- | :--- | :--- |
| `/` | Landing page (cold visitor entry) | Short hero (≤10 words), subheadline (≤25 words), primary CTA ("Audit my LLM spend"), mocked social proof (labeled mocked), interactive mini preview or 3-step explanation, 5-question FAQ, footer |
| `/analyzer` | Workload input + instant results workspace | Two-tab or split intake: **Describe in plain English** (AI intake + review/edit step with `"Inferred"` badges) AND **Manual / Structured lines** (multi-line editor, persisted in `localStorage`), followed by live **Results Dashboard** |
| `/report/[slug]` | Public shareable report | Privacy-safe snapshot (zero email/company), same visual polish as results page, Meterline CTA (if >$1k/mo) or "Audit your own stack" growth-loop CTA, copy-link / share-on-X buttons |
| `/report/[slug]/opengraph-image` | Dynamic 1200×630 PNG preview | Savings headline, current → optimized, brand mark, zero PII |

## 3. Primary User Journey (Cold Visitor → Share Loop)

1. **Arrive at `/`:** Immediately understands what it does and that **no login is required**. Clicks "Analyze my stack".
2. **Choose Intake Path on `/analyzer`:**
   - *Fast path:* Pastes plain-English summary (e.g., support bot + nightly ticket tagging) → clicks "Parse workload" → sees structured fields highlighted with subtle `"Inferred"` amber pills → reviews/edits → clicks "Calculate savings".
   - *Direct path:* Adds/edits structured workload lines directly (also pre-loaded if AI is unavailable or user prefers spreadsheets). Also offer 1-click "Load sample stack" so curious visitors can see the dashboard in 1 second.
3. **Inspect Results Dashboard (NO email wall):**
   - **Hero Savings Strip:** Big, crisp KPIs (`Current / mo` → `Optimized / mo` → `Monthly Savings` → `Annual Savings`), with Meterline's extra 20% committed-capacity savings shown cleanly as a clearly labeled secondary toggle/row so numbers stay trustworthy.
   - **Conditional Callout:**
     - If `savings > $1,000/mo`: High-clarity Meterline banner ("Capture even more with committed-use capacity — talk to Meterline").
     - If `savings < $50/mo`: Honest calm banner ("You're already running a lean stack") + price-drop alert input.
   - **Lever Waterfall / Contribution Chart (Recharts):** Shows exact dollars from Downgrade, Smart Routing, Prompt Caching, and Batch Pricing, plus short explanation of **why levers are applied in this order** (no double-counting).
   - **Per-Line Breakdown Cards:** `Current model ($X/mo)` → `Recommended change ($Y/mo)` → `Save $Z/mo` + concise 1-sentence reason + expandable **Top 3 Model Alternatives** comparison table (price, quality tier, trade-off).
4. **Save & Share (Optional Post-Result Action):**
   - Inline clean card below results: enter email (+ optional company, role, monthly spend band) → saves to PostgreSQL → sends Resend link → reveals public `/report/[slug]` URL + Copy/Share on X.

## 4. Accessibility & Lighthouse Targets

- Semantic landmarks (`<header>`, `<main>`, `<section>`, `<footer>`), proper heading hierarchy (`h1` → `h2` → `h3`).
- Explicit `<label htmlFor>` on every form control, slider, and select.
- Full keyboard support (focus rings, Escape to close dialogs, accessible Radix/shadcn primitives).
- Color contrast ≥ 4.5:1 for all body/muted text and buttons.
- Zero layout shift (CLS) — fixed height containers for charts and explicit image dimensions.
- Targets on deployed mobile URL: Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90.

## 5. Key Components Structure

- `src/components/layout/`: `Navbar`, `Footer`, `PageContainer`
- `src/components/forms/`: `PlainEnglishIntake`, `WorkloadLineCard`, `WorkloadForm`, `LeadCaptureCard`, `PriceAlertCard`
- `src/components/dashboard/`: `SavingsHero`, `ThresholdBanner`, `PerLineBreakdown`, `TopAlternativesTable`, `AssumptionsDisclosure`, `ShareBar`
- `src/components/charts/`: `LeverContributionChart` (Recharts responsive bar/waterfall chart)
- `src/components/ui/`: shadcn/ui base primitives
