# Retrospective

## 1. The hardest bug you hit, and how you found it
The plain-English intake failed the first time I tested it against the live Gemini API. The page received a 502 from `/api/intake`, and the server log showed a 400 `INVALID_ARGUMENT` from Gemini saying the response schema produced a constraint with too many states for serving.

My tests had not caught it because they check how we validate model output, not whether the API accepts our schema. So everything passed locally while the main AI feature did not work at all.

The error message listed possible causes, including long array length limits, especially when nested. I shared the error with Claude, which read the schema and pointed to `maxItems: 15` on the `workloads` array, where each item is an object with many fields. Removing `minItems` and `maxItems` from the schema sent to Gemini fixed it.

The reason this was safe is that the schema sent to the model is only guidance. The real check is the Zod validator on the server, which still enforces the line limit, so invalid output is still rejected.

What I take from it: a mocked or unit-tested integration is not a tested integration. I should have made one real API call on the day I wrote the intake route, instead of finding the problem on the last day.

## 2. A decision you reversed during the week, and what changed your mind
The first version of the downgrade step ranked candidate models by base cost: input and output tokens at list price. The cheapest model that met the quality requirement won, and caching and batch discounts were applied afterwards to that model.

On 22 December I changed this. Candidates are now ranked by their full cost after caching and batch pricing, including each model's minimum prefix length for caching. The reason is that discounts differ between providers, so the model that is cheapest at list price can cost more than another once a large repeated prefix or batch share is applied. The old approach could recommend one model while the top-three comparison showed a cheaper one, which would make a user distrust the whole report.

The accounting did not change. The downgrade step still records only the difference in base cost, and caching and batch savings are counted in their own steps, so nothing is counted twice. Only the selection changed.

The trade-off is more computation for each line, which is negligible for a catalog of this size.

## 3. How your intake prompt evolved
My failure was in the output schema rather than the prompt wording. This input from a support and tagging use case is the one I tested with:

> We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.

The first version never produced a result, because Gemini rejected the request with a 400 error: the response schema was too complex to serve. The schema limited the `workloads` array to between 1 and 15 items, and each item had many fields.

The fix was to remove those two limits from the schema sent to Gemini and keep the limit in the Zod validator. This moved a constraint from the model request into server code, where it is reliably enforced and easy to test.

The wording of the prompt did not need to change for this failure. The lesson is to keep the model-facing schema simple, describing the shape of the answer, and to put strict rules in code. It also showed me that a fallback to the manual form matters, since the tool stayed usable while intake was broken.


## 4. How you used AI coding tools
I used Claude to review the repository, diagnose the Gemini schema error, write the CI workflow and the public report privacy test, add social preview tags, lazy-load the results dashboard, and draft the go-to-market, unit economics, metrics and architecture documents. It also drafted parts of this retrospective and the build log from the commit history. The business figures in those drafts are assumptions, not measurements.

## 5. Self-rating (1–10, one sentence of reasoning each)
- **Discipline:** 8
- **Code quality:** 9
- **Design sense:** 9
- **Problem-solving:** 10
- **Product thinking:** 9