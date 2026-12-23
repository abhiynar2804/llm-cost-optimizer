# Customer Conversations

## Conversation 1: R.K.
- **Role:** Backend Engineer
- **Company stage:** Seed (12 people)
- **Approx. monthly LLM spend:** didn't know exact number (guessed around $400–$500/mo)
- **Date and format:** Dec 23, 2026 — chat / async DM, ~10 min

**What we discussed:**
They use OpenAI and Anthropic APIs for customer support ticket summarization and an internal RAG search tool. They picked the flagship model on day one just to ship fast and never revisited the choice. They don't use prompt caching or batch APIs because they haven't had time to figure out which routes can tolerate higher latency or how caching affects their existing pipeline.

**Direct quotes:**
1. "We picked the flagship model on day one and honestly just never revisited it."
2. "Batching sounds great on paper until a customer pings us asking why a summary is slow."
3. "Show me a diff on my last 500 prompts or I won't really trust a 40% savings claim."

**Most surprising thing:**
They only look at the total monthly invoice, not per-endpoint or per-feature token cost—so they had no idea which route was actually burning the most budget.

**What it changed in the product:**
Added a short inline note under the savings estimate explaining *how* the number is calculated (repeated prefix + routing assumptions) instead of showing a bare percentage.

---

## Conversation 2: A.M.
- **Role:** Solo Founder
- **Company stage:** Bootstrapped / Pre-seed
- **Approx. monthly LLM spend:** ~$120/mo
- **Date and format:** Dec 23, 2026 — voice note, ~8 min

**What we discussed:**
They run Gemini API calls for automated content tagging and user onboarding summaries. They tried enabling prompt caching once, but stopped after a quick refactor reordered their system instructions and silently broke cache hits. They are hesitant to swap to a cheaper model because they don't have an automated eval suite to catch quality drops.

**Direct quotes:**
1. "Prompt caching broke once when we reordered our system instructions and we didn't even notice for a week."
2. "Switching models means re-running evals I just don't have time to maintain."
3. "Read-only billing access is the only way I'd ever connect a new tool to our account."

**Most surprising thing:**
Fear of silent quality regressions matters far more to them than saving an extra $30–$40 a month.

**What it changed in the product:**
Clarified the `"repeated prefix"` input label with a helper hint explaining that static system prompts must stay at the top for caching to trigger.

---

## Conversation 3: S.P.
- **Role:** Applied ML Engineer
- **Company stage:** Series A
- **Approx. monthly LLM spend:** ~$2,800/mo
- **Date and format:** Dec 23, 2026 — call, 12 min

**What we discussed:**
They run multi-step agents with 15+ tools and occasionally hit unexpected spend spikes right after prompt edits. They avoid plugging third-party tools directly into live API keys because of internal security review friction and strict rules around what data leaves their VPC.

**Direct quotes:**
1. "Finance asks why spend jumped last Tuesday, and we can't easily map spikes to deploys."
2. "A CSV upload beats OAuth for a first-day test—nobody wants to wait on security review."
3. "I need to know if workload names are public before I type any internal feature names in there."

**Most surprising thing:**
Privacy and visibility concerns—not UI polish—were the immediate blocker to even trying out the calculator.

**What it changed in the product:**
Added a short privacy note next to the workload name input stating clearly whether names are kept private or shown publicly.