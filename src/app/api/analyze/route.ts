import { NextResponse } from "next/server";
import { analyzeRequestSchema } from "@/lib/validation";
import {
  UnsupportedModelError,
  analyzeWorkloads,
} from "@/lib/cost-engine";
import type { ApiErrorResponse, CostAnalysisResult } from "@/types";

export const runtime = "nodejs";

function jsonError(
  status: number,
  body: ApiErrorResponse
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(body, { status });
}

/**
 * POST /api/analyze
 *
 * Pure deterministic server-side cost calculation endpoint.
 * - Validates all incoming workload fields with Zod.
 * - Ignores any client-submitted prices, totals, or savings (Zod strips unknown fields;
 *   engine always reads verified prices from `src/lib/pricing/catalog.ts`).
 * - Zero AI calls, zero DB writes.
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

  const parsed = analyzeRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return jsonError(400, {
      error: {
        code: "VALIDATION_ERROR",
        message: first?.message ?? "Please provide valid workload entries.",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || undefined,
          message: issue.message,
        })),
      },
    });
  }

  try {
    const result: CostAnalysisResult = analyzeWorkloads(parsed.data.workloads);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof UnsupportedModelError) {
      return jsonError(400, {
        error: {
          code: "VALIDATION_ERROR",
          message: error.message,
          details: [{ field: "modelId", message: error.message }],
        },
      });
    }

    console.error("[TokenTrim] Cost analysis error:", error);
    return jsonError(500, {
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to analyze workloads right now. Please try again.",
      },
    });
  }
}
