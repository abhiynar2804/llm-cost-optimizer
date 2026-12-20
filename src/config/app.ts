export const APP_CONFIG = {
  name: "TokenTrim",
  parentBrand: "Meterline",
  tagline: "Cut your LLM API bill without guessing.",
  description:
    "Audit monthly LLM spend across 6+ providers, uncover double-count-free savings across downgrade, routing, caching, and batch pricing, and share a privacy-safe public report.",
  repoName: "llm-cost-optimizer",
} as const;

export const LIMITS = {
  maxWorkloadLines: 15,
  maxIntakeInputChars: 2000,
  maxDailyAiSpendUsd: 5.0,
  maxRequestsPerMonth: 100_000_000,
  maxTokensPerRequest: 2_000_000,
  maxCompanyNameChars: 120,
  maxRoleChars: 80,
  maxWorkloadNameChars: 100,
} as const;

export const THRESHOLDS = {
  /** Savings >= $1,000/mo prominently surface Meterline committed capacity CTA. */
  highSavingsMonthlyUsd: 1000,
  /** Savings < $50/mo trigger an honest "already efficient" state (no fake savings). */
  lowSavingsMonthlyUsd: 50,
  /** Flat assumed committed-use discount offered by Meterline on top of list price. */
  meterlineCommittedDiscountPct: 0.2,
} as const;

export const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#levers", label: "Savings levers" },
  { href: "/#faq", label: "FAQ" },
] as const;
