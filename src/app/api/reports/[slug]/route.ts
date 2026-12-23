import { NextResponse } from "next/server";
import { getPublicReportBySlug } from "@/lib/db/report-queries";
import type { ApiErrorResponse } from "@/types";

export const runtime = "nodejs";

/**
 * GET /api/reports/[slug]
 *
 * Returns the public shareable report snapshot.
 * `getPublicReportBySlug()` uses an explicit Prisma `select` allowlist so
 * `email`, `companyName`, `role`, and `monthlySpendBand` are NEVER returned.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug || slug.length < 4 || slug.length > 32) {
    const body: ApiErrorResponse = {
      error: {
        code: "NOT_FOUND",
        message: "Report not found.",
      },
    };
    return NextResponse.json(body, { status: 404 });
  }

  try {
    const report = await getPublicReportBySlug(slug);
    if (!report) {
      const body: ApiErrorResponse = {
        error: {
          code: "NOT_FOUND",
          message: "Report not found.",
        },
      };
      return NextResponse.json(body, { status: 404 });
    }

    return NextResponse.json(report, { status: 200 });
  } catch (error) {
    console.error("[TokenTrim] Fetch public report error:", error);
    const body: ApiErrorResponse = {
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to load this report right now.",
      },
    };
    return NextResponse.json(body, { status: 500 });
  }
}
