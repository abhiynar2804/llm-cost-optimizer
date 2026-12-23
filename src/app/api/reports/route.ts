import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { createReportRequestSchema } from "@/lib/validation";
import { UnsupportedModelError, analyzeWorkloads } from "@/lib/cost-engine";
import { prisma } from "@/lib/db/prisma";
import { generateReportSlug, getCanonicalAppUrl } from "@/lib/db/slug";
import { sendReportEmail } from "@/lib/email/send-report-email";
import { checkLeadRateLimit, extractClientIp } from "@/lib/rate-limit/guards";
import type { ApiErrorResponse, CreateReportApiResponse } from "@/types";

export const runtime = "nodejs";

function jsonError(
  status: number,
  body: ApiErrorResponse,
  extraHeaders?: HeadersInit
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(body, { status, headers: extraHeaders });
}

/**
 * POST /api/reports
 *
 * Saves a workload snapshot + private Lead record in Neon PostgreSQL via Prisma,
 * sends a Resend transactional email containing the public shareable report URL,
 * and returns the public slug & summary.
 *
 * Security invariants:
 * - Rate limited per IP (5 req / 10 min) via Upstash Redis.
 * - ALWAYS recomputes costs deterministically on the server (never trusts client totals).
 * - Email & companyName are stored ONLY on the private `Lead` table.
 */
export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError(400, {
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body must be valid JSON.",
      },
    });
  }

  const parsed = createReportRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return jsonError(400, {
      error: {
        code: "VALIDATION_ERROR",
        message: first?.message ?? "Please check your email and workload inputs.",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || undefined,
          message: issue.message,
        })),
      },
    });
  }

  const ip = extractClientIp(request.headers);
  const rateLimit = await checkLeadRateLimit(ip);
  if (!rateLimit.allowed) {
    return jsonError(
      429,
      {
        error: {
          code: "RATE_LIMITED",
          message:
            "Too many save requests from your IP. Please wait a few minutes and try again.",
        },
      },
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  let analysis;
  try {
    analysis = analyzeWorkloads(parsed.data.workloads);
  } catch (error) {
    if (error instanceof UnsupportedModelError) {
      return jsonError(400, {
        error: {
          code: "VALIDATION_ERROR",
          message: error.message,
        },
      });
    }
    throw error;
  }

  const slug = generateReportSlug(10);
  const reportUrl = `${getCanonicalAppUrl()}/report/${slug}`;

  try {
    const saved = await prisma.$transaction(async (tx) => {
      const report = await tx.report.create({
        data: {
          slug,
          pricingVersion: analysis.pricingVersion,
          currentMonthlyUsd: analysis.currentMonthlyUsd,
          optimizedMonthlyUsd: analysis.optimizedMonthlyUsd,
          monthlySavingsUsd: analysis.monthlySavingsUsd,
          annualSavingsUsd: analysis.annualSavingsUsd,
          committedCapacitySavingsUsd: analysis.committedCapacitySavingsUsd,
          leverBreakdownJson:
            analysis.leverTotals as unknown as Prisma.InputJsonValue,
          resultsSnapshotJson: analysis as unknown as Prisma.InputJsonValue,
          isEfficient: analysis.isEfficient,
          workloads: {
            create: parsed.data.workloads.map((w, idx) => ({
              name: w.name,
              provider: w.provider,
              modelId: w.modelId,
              requestsPerMonth: w.requestsPerMonth,
              avgInputTokens: w.avgInputTokens,
              avgOutputTokens: w.avgOutputTokens,
              taskType: w.taskType,
              qualityRequirement: w.qualityRequirement,
              repeatedPrefixPct: w.repeatedPrefixPct,
              batchEligiblePct: w.batchEligiblePct,
              wasAiInferred: Boolean(w.wasAiInferred),
              sortOrder: idx,
            })),
          },
        },
      });

      const lead = await tx.lead.create({
        data: {
          reportId: report.id,
          email: parsed.data.email,
          companyName: parsed.data.companyName || null,
          role: parsed.data.role || null,
          monthlySpendBand: parsed.data.monthlySpendBand || null,
          intent: parsed.data.intent,
          emailSent: false,
        },
      });

      return { report, lead };
    });

    // Send transactional email outside DB transaction; if email fails, still return 201 with report URL
    const emailResult = await sendReportEmail({
      to: parsed.data.email,
      reportUrl,
      currentMonthlyUsd: analysis.currentMonthlyUsd,
      optimizedMonthlyUsd: analysis.optimizedMonthlyUsd,
      monthlySavingsUsd: analysis.monthlySavingsUsd,
      annualSavingsUsd: analysis.annualSavingsUsd,
      isEfficient: analysis.isEfficient,
    });

    if (emailResult.sent) {
      await prisma.lead.update({
        where: { id: saved.lead.id },
        data: { emailSent: true, emailSentAt: new Date() },
      });
    }

    const payload: CreateReportApiResponse = {
      slug: saved.report.slug,
      reportUrl,
      emailSent: emailResult.sent,
      summary: {
        currentMonthlyUsd: analysis.currentMonthlyUsd,
        optimizedMonthlyUsd: analysis.optimizedMonthlyUsd,
        monthlySavingsUsd: analysis.monthlySavingsUsd,
        annualSavingsUsd: analysis.annualSavingsUsd,
      },
    };

    return NextResponse.json(payload, { status: 201 });
  } catch (error) {
    console.error("[TokenTrim] Save report error:", error);
    return jsonError(500, {
      error: {
        code: "INTERNAL_ERROR",
        message:
          "Database is temporarily unavailable. Your local results are still safe — please configure DATABASE_URL and try again.",
      },
    });
  }
}
