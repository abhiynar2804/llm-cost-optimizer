import Link from "next/link";
import { ArrowRight, Calculator, Layers, ShieldCheck } from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageContainer } from "@/components/layout/page-container";

const PILLARS = [
  {
    icon: Layers,
    title: "6+ Providers Compared",
    description:
      "Flagship, mid-tier, and smallest models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight providers.",
  },
  {
    icon: Calculator,
    title: "Deterministic Cost Math",
    description:
      "Sequential waterfall calculation (downgrade, routing, caching, batch) with zero double-counting and zero AI in the math.",
  },
  {
    icon: ShieldCheck,
    title: "No Login Required",
    description:
      "Run your audit immediately. Shareable reports strip email and company name automatically so public links stay safe.",
  },
] as const;

export default function HomePage() {
  return (
    <PageContainer className="py-16 sm:py-24">
      <section className="mx-auto max-w-3xl text-center">
        <Badge variant="savings" className="mb-6">
          Phase 2 Foundation Ready · No Login Required
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          {APP_CONFIG.tagline}
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {APP_CONFIG.description}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/analyzer">
              Start workload audit
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="#levers">See how savings work</Link>
          </Button>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Workload intake and deterministic cost engine arrive in Phases 3–4.
        </p>
      </section>

      <section
        id="levers"
        className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Core platform capabilities"
      >
        {PILLARS.map(({ icon: Icon, title, description }) => (
          <Card key={title} className="bg-card">
            <CardHeader>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </PageContainer>
  );
}
