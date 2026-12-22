# Landing Copy — TokenTrim (Meterline LLM Cost Optimizer)

## Hero Section

- **Headline (7 words):** Cut your LLM API bill without guessing.
- **Subheadline (23 words):** Audit multi-model AI workloads in two minutes. See exact savings from model downgrades, caching, batching, and routing—with zero login required.
- **Primary CTA:** Audit my LLM spend
- **Secondary CTA:** See how the math works

---

## Social Proof Block *(Mocked for MVP Launch Preview)*

> **Note:** The testimonials and metrics below are **mocked** placeholders for the Product Hunt launch preview, as permitted by the assignment brief. Real customer quotes live separately in `CUSTOMER_CONVERSATIONS.md`.

- **Mocked Metric 1:** `18 models` across `6 providers` audited against published list pricing
- **Mocked Metric 2:** `0%` AI in the cost math — 100% deterministic TypeScript waterfall
- **Mocked Quote 1 *(Mocked)*:** *"We were sending 200k nightly classification jobs to a frontier model just because nobody had time to benchmark alternatives. TokenTrim paid for itself in 90 seconds."* — **Maya K., VP Engineering at Series A Support SaaS (Mocked)**
- **Mocked Quote 2 *(Mocked)*:** *"Finally a calculator that doesn't double-count prompt caching on top of a model downgrade."* — **Devon R., Staff ML Engineer (Mocked)**

---

## Frequently Asked Questions (5 Real Questions)

### 1. Is my data stored?
No login is required, and nothing is saved to our database while you explore or calculate results—your workload inputs stay in your browser's `localStorage`. Your data is only persisted on our server if you explicitly choose to enter your email to save and share a report. Even then, shared public URLs strip your email and company name completely.

### 2. How accurate is this?
Every dollar is calculated deterministically from published per-token, cache-read, cache-write, and batch rates verified against official provider pricing pages (see `PRICING_SOURCES.md`). We apply levers in a strict sequential waterfall so savings are never double-counted. Routing splits and cache hit rates are clearly disclosed heuristics, so we always recommend running a 50–100 prompt eval on your own data before switching production models.

### 3. Why doesn't AI calculate the savings?
LLMs are great at turning messy plain-English descriptions into structured draft numbers, so we use Google Gemini *only* for optional intake parsing—followed by an editable review step where every inferred field is flagged. All pricing math and model comparisons run in pure, unit-tested TypeScript code.

### 4. What if my stack is already well-optimized?
We never invent savings. If your total list-price savings are under $50/month, TokenTrim tells you honestly that your setup is already lean and lets you subscribe to price-drop alerts when providers cut rates for your models.

### 5. What is Meterline's 20% committed capacity discount?
Meterline sells committed-use API capacity at a flat assumed 20% discount off list price and runs a routing gateway. In your report, this 20% commercial offer is shown *separately* after all public list-price optimizations (downgrade, routing, caching, batch) so you can audit both numbers independently.
