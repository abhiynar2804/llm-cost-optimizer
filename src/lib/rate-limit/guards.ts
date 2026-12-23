import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { LIMITS } from "@/config/app";

const MICRO_USD_PER_USD = 1_000_000;
const HARD_MAX_DAILY_CAP_MICRO_USD =
  LIMITS.maxDailyAiSpendUsd * MICRO_USD_PER_USD;

/**
 * Conservative worst-case cost reservation per Gemini intake call (in USD).
 * At ~$0.015/req ceiling, even 333 requests/day hits the $5.00 hard safety cap.
 * Actual spend on Flash-tier models is typically far lower (<$0.002/req).
 */
export const CONSERVATIVE_INTAKE_RESERVATION_USD = 0.015;
export const CONSERVATIVE_INTAKE_RESERVATION_MICRO_USD = Math.round(
  CONSERVATIVE_INTAKE_RESERVATION_USD * MICRO_USD_PER_USD
);

let cachedRedis: Redis | null | undefined;
let cachedIntakeRatelimit: Ratelimit | null | undefined;
let cachedLeadRatelimit: Ratelimit | null | undefined;
let warnedMissingRedis = false;

// Process-local fallback stores (used ONLY when Upstash env vars are absent in local dev).
const memoryRateMap = new Map<string, number[]>();
const memoryDailySpendMicroUsd = new Map<string, number>();

function getRedisClient(): Redis | null {
  if (cachedRedis !== undefined) {
    return cachedRedis;
  }

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || url.includes("YOUR-ENDPOINT")) {
    if (!warnedMissingRedis && process.env.NODE_ENV !== "test") {
      warnedMissingRedis = true;
      console.warn(
        "[TokenTrim] Upstash Redis credentials not configured; using process-local rate limit and $5/day spend guard."
      );
    }
    cachedRedis = null;
    return null;
  }

  cachedRedis = new Redis({ url, token });
  return cachedRedis;
}

function getIntakeRatelimit(): Ratelimit | null {
  if (cachedIntakeRatelimit !== undefined) {
    return cachedIntakeRatelimit;
  }
  const redis = getRedisClient();
  if (!redis) {
    cachedIntakeRatelimit = null;
    return null;
  }
  cachedIntakeRatelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "10 m"),
    analytics: false,
    prefix: "tokentrim:ratelimit:intake",
  });
  return cachedIntakeRatelimit;
}

/**
 * Parses DAILY_AI_SPEND_CAP_USD and strictly clamps it to [0, 5.00] USD
 * so a misconfigured environment variable can never bypass the assignment's
 * hard $5/day AI cost ceiling.
 */
export function getDailySpendCapMicroUsd(
  rawEnv: string | undefined = process.env.DAILY_AI_SPEND_CAP_USD
): number {
  if (!rawEnv || rawEnv.trim() === "") {
    return HARD_MAX_DAILY_CAP_MICRO_USD;
  }
  const parsed = Number(rawEnv);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return HARD_MAX_DAILY_CAP_MICRO_USD;
  }
  const clampedUsd = Math.min(parsed, LIMITS.maxDailyAiSpendUsd);
  return Math.round(clampedUsd * MICRO_USD_PER_USD);
}

export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export async function checkIntakeRateLimit(ip: string): Promise<RateLimitResult> {
  const limiter = getIntakeRatelimit();
  if (limiter) {
    try {
      const result = await limiter.limit(ip);
      return {
        allowed: result.success,
        retryAfterSeconds: result.success
          ? 0
          : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
      };
    } catch (error) {
      console.error("[TokenTrim] Upstash rate limit error:", error);
      // Fail safely to process-local window if Redis temporarily errors
    }
  }

  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxRequests = 10;
  const key = `intake:${ip}`;
  const recent = (memoryRateMap.get(key) ?? []).filter(
    (ts) => now - ts < windowMs
  );

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  recent.push(now);
  memoryRateMap.set(key, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

function getLeadRatelimit(): Ratelimit | null {
  if (cachedLeadRatelimit !== undefined) {
    return cachedLeadRatelimit;
  }
  const redis = getRedisClient();
  if (!redis) {
    cachedLeadRatelimit = null;
    return null;
  }
  cachedLeadRatelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "10 m"),
    analytics: false,
    prefix: "tokentrim:ratelimit:lead",
  });
  return cachedLeadRatelimit;
}

export async function checkLeadRateLimit(ip: string): Promise<RateLimitResult> {
  const limiter = getLeadRatelimit();
  if (limiter) {
    try {
      const result = await limiter.limit(ip);
      return {
        allowed: result.success,
        retryAfterSeconds: result.success
          ? 0
          : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
      };
    } catch (error) {
      console.error("[TokenTrim] Upstash lead rate limit error:", error);
    }
  }

  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxRequests = 5;
  const key = `lead:${ip}`;
  const recent = (memoryRateMap.get(key) ?? []).filter(
    (ts) => now - ts < windowMs
  );

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  recent.push(now);
  memoryRateMap.set(key, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

export interface SpendReservationResult {
  allowed: boolean;
  dateKey: string;
  projectedMicroUsd: number;
  capMicroUsd: number;
  source: "redis" | "memory";
}

/**
 * Atomically reserves conservative request spend BEFORE calling Gemini.
 * If the reservation pushes daily spend past the cap ($5.00 max), it rolls
 * back and denies the request.
 */
export async function reserveDailyAiSpend(
  reserveMicroUsd: number = CONSERVATIVE_INTAKE_RESERVATION_MICRO_USD,
  capMicroUsd: number = getDailySpendCapMicroUsd()
): Promise<SpendReservationResult> {
  const dateKey = getUtcDateKey();
  const redisKey = `tokentrim:ai:spend:${dateKey}`;
  const redis = getRedisClient();

  if (redis) {
    try {
      const projected = await redis.incrby(redisKey, reserveMicroUsd);
      if (projected === reserveMicroUsd) {
        await redis.expire(redisKey, 48 * 60 * 60);
      }
      if (projected > capMicroUsd) {
        await redis.decrby(redisKey, reserveMicroUsd);
        return {
          allowed: false,
          dateKey,
          projectedMicroUsd: projected,
          capMicroUsd,
          source: "redis",
        };
      }
      return {
        allowed: true,
        dateKey,
        projectedMicroUsd: projected,
        capMicroUsd,
        source: "redis",
      };
    } catch (error) {
      console.error("[TokenTrim] Upstash spend guard error:", error);
      // Fail closed if Redis is configured but unreachable, preventing unbounded spend
      return {
        allowed: false,
        dateKey,
        projectedMicroUsd: capMicroUsd + reserveMicroUsd,
        capMicroUsd,
        source: "redis",
      };
    }
  }

  const current = memoryDailySpendMicroUsd.get(dateKey) ?? 0;
  const projected = current + reserveMicroUsd;
  if (projected > capMicroUsd) {
    return {
      allowed: false,
      dateKey,
      projectedMicroUsd: projected,
      capMicroUsd,
      source: "memory",
    };
  }
  memoryDailySpendMicroUsd.set(dateKey, projected);
  return {
    allowed: true,
    dateKey,
    projectedMicroUsd: projected,
    capMicroUsd,
    source: "memory",
  };
}

/**
 * Refunds part of a conservative reservation after a failed call (or adjusts
 * down to actual estimated spend).
 */
export async function adjustDailyAiSpend(
  dateKey: string,
  deltaMicroUsd: number,
  source: "redis" | "memory"
): Promise<void> {
  if (deltaMicroUsd === 0) return;

  if (source === "redis") {
    const redis = getRedisClient();
    if (!redis) return;
    try {
      const redisKey = `tokentrim:ai:spend:${dateKey}`;
      await redis.incrby(redisKey, deltaMicroUsd);
    } catch (error) {
      console.error("[TokenTrim] Failed to reconcile Redis AI spend:", error);
    }
    return;
  }

  const current = memoryDailySpendMicroUsd.get(dateKey) ?? 0;
  memoryDailySpendMicroUsd.set(dateKey, Math.max(0, current + deltaMicroUsd));
}

/** Test helper to reset process-local guard state cleanly between unit tests. */
export function __resetInMemoryGuardsForTests(): void {
  memoryRateMap.clear();
  memoryDailySpendMicroUsd.clear();
}
