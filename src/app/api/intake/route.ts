import { NextResponse } from "next/server";
import { intakeRequestSchema } from "@/lib/validation";
import {
  AiIntakeError,
  extractWorkloadsWithGemini,
  isGeminiConfigured,
} from "@/lib/ai/gemini-intake";
import {
  CONSERVATIVE_INTAKE_RESERVATION_MICRO_USD,
  adjustDailyAiSpend,
  checkIntakeRateLimit,
  extractClientIp,
  reserveDailyAiSpend,
} from "@/lib/rate-limit/guards";
import type { ApiErrorResponse, IntakeApiResponse } from "@/types";

export const runtime = "nodejs";

function jsonError(
  status: number,
  body: ApiErrorResponse,
  extraHeaders?: HeadersInit
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(body, { status, headers: extraHeaders });
}

/**
 * POST /api/intake
 *
 * The ONLY endpoint that calls an LLM (Google Gemini).
 * Converts a plain-English workload description into structured, Zod-validated
 * workload lines flagged with `inferredFields` for mandatory user review.
 *
 * Abuse protection layers:
 * 1. Request schema validation (10–2,000 characters max).
 * 2. Per-IP sliding-window rate limit (10 req / 10 min) via Upstash Redis.
 * 3. Atomic hard daily spend cap (<= $5.00/day) reserved before calling Gemini.
 * 4. Strict server-side timeout + bounded maxOutputTokens.
 * 5. Graceful fallback message if AI is disabled, capped, timed out, or invalid.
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

  const parsed = intakeRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(400, {
      error: {
        code: "VALIDATION_ERROR",
        message:
          parsed.error.issues[0]?.message ??
          "Please provide a valid workload description.",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join(".") || undefined,
          message: issue.message,
        })),
      },
    });
  }

  // Allow fast graceful fallback without consuming rate limit/budget if AI is off
  if (!isGeminiConfigured()) {
    return jsonError(503, {
      error: {
        code: "AI_UNAVAILABLE",
        message:
          "Plain-English AI intake is turned off right now. Please add your workloads manually below.",
      },
    });
  }

  const ip = extractClientIp(request.headers);
  const rateLimit = await checkIntakeRateLimit(ip);
  if (!rateLimit.allowed) {
    return jsonError(
      429,
      {
        error: {
          code: "RATE_LIMITED",
          message:
            "Too many AI parsing requests from your IP. Please wait a bit or fill out the manual form below.",
        },
      },
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  const reservation = await reserveDailyAiSpend(
    CONSERVATIVE_INTAKE_RESERVATION_MICRO_USD
  );
  if (!reservation.allowed) {
    return jsonError(503, {
      error: {
        code: "DAILY_CAP_REACHED",
        message:
          "Today's free AI parsing limit ($5/day safety cap) has been reached. The calculator still works 100% — please enter your workloads manually below.",
      },
    });
  }

  try {
    const result = await extractWorkloadsWithGemini(parsed.data.description);
    const payload: IntakeApiResponse = {
      workloads: result.workloads,
      warnings: result.warnings,
    };
    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    // Refund reservation only when we know no upstream call ran (e.g., not configured)
    if (error instanceof AiIntakeError && error.code === "AI_NOT_CONFIGURED") {
      await adjustDailyAiSpend(
        reservation.dateKey,
        -CONSERVATIVE_INTAKE_RESERVATION_MICRO_USD,
        reservation.source
      );
    }

    const message =
      error instanceof AiIntakeError
        ? error.message
        : "AI intake failed unexpectedly. Please enter your workloads manually below.";

    return jsonError(502, {
      error: {
        code: "AI_UNAVAILABLE",
        message,
      },
    });
  }
}
