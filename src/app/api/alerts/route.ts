import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { createAlertRequestSchema } from "@/lib/validation";
import { prisma } from "@/lib/db/prisma";
import { checkLeadRateLimit, extractClientIp } from "@/lib/rate-limit/guards";
import type { ApiErrorResponse, CreateAlertApiResponse } from "@/types";

export const runtime = "nodejs";

function jsonError(
  status: number,
  body: ApiErrorResponse,
  extraHeaders?: HeadersInit
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(body, { status, headers: extraHeaders });
}

/**
 * POST /api/alerts
 *
 * Price-drop alert signup shown on the honest <$50/month efficient-stack banner.
 * Protected by Upstash Redis per-IP rate limiting (5 req / 10 min) and Zod.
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

  const parsed = createAlertRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(400, {
      error: {
        code: "VALIDATION_ERROR",
        message:
          parsed.error.issues[0]?.message ??
          "Please enter a valid email address.",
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
            "Too many requests from your IP. Please wait a few minutes and try again.",
        },
      },
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  try {
    let reportId: string | null = null;
    if (parsed.data.reportSlug) {
      const report = await prisma.report.findUnique({
        where: { slug: parsed.data.reportSlug },
        select: { id: true },
      });
      reportId = report?.id ?? null;
    }

    await prisma.lead.create({
      data: {
        email: parsed.data.email,
        intent: "price_alert",
        reportId,
        priceAlerts: {
          create: {
            trackedModelsJson:
              parsed.data.trackedModels as unknown as Prisma.InputJsonValue,
            active: true,
          },
        },
      },
    });

    const payload: CreateAlertApiResponse = { subscribed: true };
    return NextResponse.json(payload, { status: 201 });
  } catch (error) {
    console.error("[TokenTrim] Price alert signup error:", error);
    return jsonError(500, {
      error: {
        code: "INTERNAL_ERROR",
        message: "Unable to save your alert subscription right now.",
      },
    });
  }
}
