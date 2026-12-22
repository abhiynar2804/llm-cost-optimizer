import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageContainer } from "@/components/layout/page-container";

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: Sparkles,
    title: "Describe or enter your stack",
    description:
      "Paste plain English (parsed by Gemini with editable review) or configure multiple workload lines across 6 providers.",
  },
  {
    step: "02",
    icon: Layers,
    title: "Deterministic 5-step waterfall",
    description:
      "We apply model downgrade, smart routing, prompt caching, and batch pricing sequentially so tokens are never double-counted.",
  },
  {
    step: "03",
    icon: Calculator,
    title: "Inspect & share your report",
    description:
      "See top-3 model alternatives, per-lever savings, and honest thresholds—with zero login required.",
  },
] as const;

const WATERFALL_STEPS = [
  {
    order: "1",
    title: "Model Downgrade",
    detail:
      "Finds the cheapest active model whose task-specific quality tier meets your requirement, ranked by post-cache/post-batch cost.",
  },
  {
    order: "2",
    title: "Smart Routing",
    detail:
      "Splits only the assumed easy share of requests to a compact model (strictly 0% if you require frontier quality throughout).",
  },
  {
    order: "3",
    title: "Prompt Caching",
    detail:
      "Applies real provider cache read/write rates and minimum prefix token thresholds (80% hit / 20% write amortization).",
  },
  {
    order: "4",
    title: "Batch Processing",
    detail:
      "Discounts only 24h async traffic on providers with verified Batch APIs, honoring caching stacking rules.",
  },
  {
    order: "5",
    title: "Meterline Committed Capacity (Optional)",
    detail:
      "Shows Meterline's hypothetical flat 20% discount separately on remaining list-price spend.",
  },
] as const;

const FAQS = [
  {
    question: "Is my data stored?",
    answer:
      "No login is required, and nothing is saved to our database while you explore or calculate results—your workload inputs stay in your browser's localStorage. Data is only persisted on our server if you explicitly enter your email to save and share a report, and public URLs strip email and company name completely.",
  },
  {
    question: "How accurate is this?",
    answer:
      "Every dollar is calculated deterministically from published per-token, cache-read, cache-write, and batch rates verified against official provider pricing pages. We apply levers sequentially so savings are never double-counted, and we always recommend running a 50–100 prompt eval on your own data before switching production models.",
  },
  {
    question: "Why doesn't AI calculate the savings?",
    answer:
      "LLMs are helpful for turning plain-English descriptions into structured draft fields, so we use Google Gemini only for optional intake parsing—followed by an editable review step. All cost math and model comparisons run in pure, unit-tested TypeScript.",
  },
  {
    question: "What if my stack is already well-optimized?",
    answer:
      "We never invent savings. If your list-price savings are under $50/month, TokenTrim tells you honestly that your setup is already lean and lets you sign up for price-drop alerts.",
  },
  {
    question: "What is Meterline's 20% committed capacity discount?",
    answer:
      "Meterline sells committed-use LLM capacity at a flat assumed 20% discount off list price and runs a routing gateway. In your report, this 20% commercial offer is displayed separately after all public list-price optimizations so both numbers stay independently auditable.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="pb-20">
      {/* Hero */}
      <section className="border-b border-border bg-card">
        <PageContainer className="py-16 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="savings" className="mb-5">
              Free · Zero Login · 18 Verified Models Across 6 Providers
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Cut your LLM API bill without guessing.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Audit multi-model AI workloads in two minutes. See exact savings
              from model downgrades, caching, batching, and routing—with zero
              login required.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/analyzer">
                  Audit my LLM spend
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="#levers">See how the math works</Link>
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                OpenAI, Anthropic, Gemini, Mistral, DeepSeek &amp; Llama
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Email asked only after you see results
              </span>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* How it works */}
      <PageContainer id="how-it-works" className="pt-16 sm:pt-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            From messy API bill to an auditable action plan
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Built for founders and engineering leads who need numbers they can
            defend in a budget review.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map(({ step, icon: Icon, title, description }) => (
            <Card key={step} className="bg-card">
              <CardHeader>
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    STEP {step}
                  </span>
                </div>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </PageContainer>

      {/* Waterfall methodology */}
      <PageContainer id="levers" className="pt-16 sm:pt-20">
        <div className="rounded-xl border border-border bg-card p-6 sm:p-10">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="mb-3">
              Zero Double-Counting
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Five levers applied in strict sequential order
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Adding standalone caching + batch + downgrade percentages
              overstates savings. {APP_CONFIG.name} applies each lever strictly
              to the remaining eligible spend from the step before it.
            </p>
          </div>

          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WATERFALL_STEPS.map((item) => (
              <li
                key={item.order}
                className="flex flex-col rounded-lg border border-border bg-background p-4"
              >
                <span className="font-mono text-xs font-bold text-primary">
                  0{item.order}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </PageContainer>

      {/* Mocked Social Proof (explicitly labeled) */}
      <PageContainer className="pt-16 sm:pt-20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            What engineering teams say
          </h2>
          <Badge variant="outline" className="text-[11px] text-muted-foreground">
            Mocked preview testimonials
          </Badge>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card>
            <CardContent className="p-6">
              <p className="text-sm leading-relaxed text-foreground">
                &ldquo;We were sending 200k nightly classification jobs to a
                frontier model just because nobody had time to benchmark
                alternatives. TokenTrim paid for itself in 90 seconds.&rdquo;
              </p>
              <p className="mt-4 text-xs font-medium text-muted-foreground">
                Maya K., VP Engineering at Series A Support SaaS{" "}
                <span className="italic">(Mocked)</span>
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <p className="text-sm leading-relaxed text-foreground">
                &ldquo;Finally a calculator that doesn&apos;t double-count
                prompt caching on top of a model downgrade.&rdquo;
              </p>
              <p className="mt-4 text-xs font-medium text-muted-foreground">
                Devon R., Staff ML Engineer{" "}
                <span className="italic">(Mocked)</span>
              </p>
            </CardContent>
          </Card>
        </div>
      </PageContainer>

      {/* FAQ */}
      <PageContainer id="faq" size="narrow" className="pt-16 sm:pt-20">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Frequently asked questions
        </h2>
        <div className="mt-6 space-y-4">
          {FAQS.map((item) => (
            <Card key={item.question}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{item.question}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.answer}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-xl border border-primary/25 bg-accent/50 p-6 sm:flex-row">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Ready to see your real numbers?
            </h3>
            <p className="text-xs text-muted-foreground">
              Takes under two minutes. No credit card or account required.
            </p>
          </div>
          <Button asChild>
            <Link href="/analyzer">
              Audit my LLM spend
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </PageContainer>
    </div>
  );
}
