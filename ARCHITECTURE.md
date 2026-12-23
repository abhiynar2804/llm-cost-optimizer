# Architecture

## System diagram

```mermaid
flowchart LR
  U[Browser] -->|plain English| I["POST /api/intake"]
  I --> G[Rate limit and daily spend cap<br/>Upstash Redis]
  G --> L[Gemini]
  L --> V[Zod validation and<br/>model ID normalisation]
  V --> U
  U --> C[Deterministic cost engine<br/>runs in the browser]
  U -->|workloads and email| R["POST /api/reports"]
  R --> E[Same cost engine<br/>recomputed on the server]
  E --> D[(Neon Postgres)]
  R --> M[Resend email]
  D --> P["/report/[slug] and preview image"]
```

## Data flow: plain English to final report
1. The visitor describes a workload (10–2,000 characters).
2. The server validates the text, applies the per-IP limit and reserves spend before calling Gemini.
3. Gemini returns JSON. It is validated with Zod, unknown model IDs are mapped to a catalog model with a warning, and inferred values are flagged.
4. The visitor reviews and edits the fields. Form state is kept in localStorage.
5. The cost engine applies downgrade, routing, caching and batch pricing in that order, each to the spend left by the previous step. Meterline's 20% is shown separately.
6. When the visitor saves, the server recomputes the result and never trusts totals from the browser. It stores a snapshot and the lead, then sends the email. If email fails, the report URL is still returned.
7. The public page reads only report and workload fields. Lead details are never selected.

## Why this stack
- **Next.js and TypeScript:** pages, API routes and preview images in one deployment, with types shared between the browser and server.
- **Pure TypeScript cost engine:** testable, repeatable and free to run. An LLM is used only to read free text.
- **Neon and Prisma:** related data (report, workload lines, leads) fits a relational database.
- **Upstash Redis:** counters shared across serverless instances, which process memory cannot provide.
- **Resend:** a simple transactional email API.

## Bounding LLM cost and latency
- One LLM endpoint, with input capped at 2,000 characters and output at 1,536 tokens.
- 10 requests per IP per 10 minutes.
- A hard cap of $5 a day. Each call reserves a conservative $0.015 first, which allows about 333 calls a day.
- If a configured Redis is unreachable for the spend check, the call is refused.
- A request timeout, 8 seconds by default.
- When AI is off, capped, slow or invalid, the manual form still works.

## Handling 10,000 reports a day
That averages about 0.12 saves per second, so peaks and external limits matter more than the average.

1. **AI budget:** the current cap allows about 333 AI calls a day. I would keep manual entry as the default at volume, cache identical descriptions and reserve cost from real token counts.
2. **Email:** move sending to a queue with retries, on a plan whose daily limit fits the volume.
3. **Public reports:** they are snapshots, so cache the page and preview image instead of querying on every view.
4. **Database:** keep pooled connections, add a retention policy and monitor slow queries.
5. **Abuse:** add bot protection to the lead form, since per-IP limits don't stop distributed traffic.
6. **Observability:** add error tracking, structured logs and alerts on spend and email failures.
7. **Prices:** move the catalog to versioned data with a scheduled check, keeping the pricing version on each report.
