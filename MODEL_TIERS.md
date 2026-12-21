# Model Quality Tiers — TokenTrim (Meterline LLM Cost Optimizer)

This file defines the `taskQualityTier` matrix used by the deterministic cost engine (`src/lib/pricing/catalog.ts`) to decide which models qualify for each `(taskType, qualityRequirement)` pair.

**Scale:**
- **`3` (Frontier):** Eligible for `"must_stay_frontier"`, `"good_enough"`, and `"cheapest_that_works"`.
- **`2` (Strong / Mid-Tier):** Eligible for `"good_enough"` and `"cheapest_that_works"`.
- **`1` (Efficient / Small):** Eligible only for `"cheapest_that_works"` (and as the easy-traffic target for smart routing on eligible tasks).

> **Honesty Rule:** Public benchmarks measure general capability, coding, or reasoning — they do **not** publish one universal score for every SaaS task type (e.g., "RAG/Q&A" vs. "customer support chat"). Below we cite the public evaluation sources we relied on **and explicitly mark subjective judgment calls** so engineers can inspect and challenge every downgrade recommendation.

---

## Public Evaluation & Documentation Sources

- **SWE-bench** (software engineering / GitHub issue resolution): https://www.swebench.com/
- **LiveBench** (contamination-free multi-step reasoning, coding, language, data analysis): https://livebench.ai/
- **Artificial Analysis** (independent intelligence index, speed, cost-efficiency): https://artificialanalysis.ai/
- **LMArena / Chatbot Arena** (blind human preference Elo rankings): https://lmarena.ai/
- **Official Provider Model Guides:**
  - OpenAI: https://openai.com/api/pricing
  - Anthropic: https://www.anthropic.com/pricing
  - Google Gemini: https://ai.google.dev/gemini-api/docs/pricing
  - Mistral: https://mistral.ai/pricing
  - DeepSeek: https://api-docs.deepseek.com/quick_start/pricing
  - Together AI: https://www.together.ai/pricing

---

## Quality Tier Matrix by Task Type

*Numeric scores correspond directly to `taskQualityTier` in `src/lib/pricing/catalog.ts`.*

| Model | Provider | Chat | Classification / Extraction | Summarisation | Code Gen | RAG / Q&A | Agentic / Multi-step | Primary Basis |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `gpt-6.3-astra` | OpenAI | 3 | 3 | 3 | 3 | 3 | 3 | Flagship tier; OpenAI positioning for complex reasoning & agentic coding; SWE-bench class |
| `gpt-6.2-sol` | OpenAI | 2 | **3** | 2 | 2 | 2 | 2 | Workhorse tier; Artificial Analysis + judgment on structured classification parity |
| `gpt-6-luna` | OpenAI | 1 | **2** | 1 | 1 | 1 | 1 | High-volume tier; judgment that simple extraction/tagging works reliably at tier 2 |
| `claude-opus-5-5` | Anthropic | 3 | 3 | 3 | 3 | 3 | 3 | Flagship tier; Anthropic positioning for heavy agents & deep reasoning; SWE-bench class |
| `claude-sonnet-5-5` | Anthropic | 2 | **3** | 2 | **3** | 2 | 2 | Mid-tier; SWE-bench / coding docs show strong coding & extraction parity |
| `claude-haiku-5-5` | Anthropic | 1 | **2** | 1 | 1 | 1 | 1 | High-throughput tier; judgment for classification/tagging adequacy |
| `gemini-3.1-pro-preview` | Google | 3 | 3 | 3 | 3 | 3 | 3 | Flagship tier (replaces retired `3-pro-preview`); LiveBench / long-context reasoning |
| `gemini-3.8-flash` | Google | 2 | **3** | 2 | 2 | 2 | 2 | Mid/fast agentic tier; Artificial Analysis + classification parity judgment |
| `gemini-3.5-flash-lite` | Google | 1 | **2** | 1 | 1 | 1 | 1 | Lite high-volume tier; judgment for classification/tagging adequacy |
| `mistral-large-latest` | Mistral | 3 | 3 | 3 | **2** | 3 | **2** | Flagship multilingual/general model; LiveBench + conservative judgment on hard code/agents |
| `mistral-small-latest` | Mistral | 2 | 2 | 2 | 1 | 2 | 1 | Mid-size general model; Artificial Analysis + conservative cap for code/agentic |
| `ministral-8b-latest` | Mistral | 1 | 1 | 1 | 1 | 1 | 1 | Edge 8B model; rated tier 1 across all tasks (high-volume/cheapest only) |
| `deepseek-v4-pro` | DeepSeek | 3 | 3 | 3 | 3 | 3 | **2** | Flagship reasoning model; LiveBench + conservative judgment on multi-step tool-use agents |
| `deepseek-flash` | DeepSeek | 2 | 2 | 2 | 2 | 2 | 1 | High-efficiency V4.1-Flash; Artificial Analysis + conservative agentic cap |
| `deepseek-chat` | DeepSeek | 2 | 2 | 2 | 2 | 2 | 1 | Legacy alias routed identically to `deepseek-flash` |
| `Llama-4-Maverick-17B-128E-Instruct-FP8` | Together AI | **2** | **3** | **2** | **2** | **2** | **2** | Open-weight MoE flagship; judgment placing it at tier 2 on frontier chat/code/agentic |
| `Llama-4-Scout-17B-16E-Instruct` | Together AI | 2 | 2 | 2 | 1 | 2 | 1 | Open-weight balanced long-context model; Artificial Analysis + conservative code/agentic cap |
| `Meta-Llama-3.1-8B-Instruct-Turbo` | Together AI | 1 | 1 | 1 | 1 | 1 | 1 | Compact 8B open-weight model; rated tier 1 across all tasks |

---

## Explicit Subjective Judgments (Not Raw Benchmark Facts)

Because no public benchmark directly scores every production prompt distribution, these conservative assumptions require user validation with their own eval set before deploying a model switch:

1. **Classification / Extraction Uplift (`+1` tier):** Mid-tier workhorses (`gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-3.8-flash`, `Llama-4-Maverick`) are scored **3** for bounded classification/extraction, and modern compact models (`gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.5-flash-lite`) are scored **2**. *Judgment:* structured label/JSON extraction has far lower reasoning variance than open-ended coding or agent loops.
2. **Code Generation Parity for `claude-sonnet-5-5`:** Scored **3** on `code_generation` based on Anthropic's balanced coding positioning and developer adoption relative to Opus; kept at **2** for `agentic_multistep` so `"must_stay_frontier"` agent loops stay conservative.
3. **Conservative Caps on Non-Frontier Agentic / Coding:** `mistral-large-latest` (code/agentic), `deepseek-v4-pro` (agentic), and `Llama-4-Maverick` (chat/code/summarisation/RAG/agentic) are placed at **2** rather than **3** to avoid over-aggressively downgrading users who explicitly requested `"must_stay_frontier"` reliability.
4. **No Quality Claims Without Verification:** These tiers exist to prevent bad downgrades (e.g., never recommending an 8B model for `"must_stay_frontier"` code generation). Teams spending >$1,000/month should still run an internal A/B eval on 50–100 real prompts before cutting over production traffic.
