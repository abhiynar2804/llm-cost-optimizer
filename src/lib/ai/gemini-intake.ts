import { GoogleGenAI } from "@google/genai";
import {
  parseAndNormalizeAiIntake,
  type NormalizedIntakeResult,
} from "@/lib/validation/ai-intake";
import {
  INTAKE_RESPONSE_JSON_SCHEMA,
  INTAKE_SYSTEM_INSTRUCTION,
} from "./intake-prompt";

export class AiIntakeError extends Error {
  public readonly code: "AI_NOT_CONFIGURED" | "TIMEOUT" | "UPSTREAM_ERROR" | "INVALID_OUTPUT";

  constructor(
    code: "AI_NOT_CONFIGURED" | "TIMEOUT" | "UPSTREAM_ERROR" | "INVALID_OUTPUT",
    message: string
  ) {
    super(message);
    this.name = "AiIntakeError";
    this.code = code;
  }
}

export interface GeminiIntakeOutput extends NormalizedIntakeResult {
  promptTokens: number;
  outputTokens: number;
}

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const MIN_TIMEOUT_MS = 2_000;
const MAX_TIMEOUT_MS = 15_000;
const DEFAULT_TIMEOUT_MS = 8_000;

function getTimeoutMs(): number {
  const parsed = Number(process.env.GEMINI_TIMEOUT_MS);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_TIMEOUT_MS;
  }
  return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, Math.round(parsed)));
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0);
}

/**
 * Calls Google Gemini API server-side to convert plain-English workload text
 * into Zod-validated, catalog-normalized workload lines.
 *
 * Uses strict JSON output, bounded output tokens, and an AbortController timeout.
 */
export async function extractWorkloadsWithGemini(
  description: string
): Promise<GeminiIntakeOutput> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiIntakeError(
      "AI_NOT_CONFIGURED",
      "Plain-English AI intake is currently disabled. Please enter your workloads manually below."
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const timeoutMs = getTimeoutMs();
  const ai = new GoogleGenAI({ apiKey });

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  let rawText: string | undefined;
  let promptTokens = 0;
  let outputTokens = 0;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: `Extract structured LLM workload lines from this description:\n\n${description}`,
      config: {
        systemInstruction: INTAKE_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: INTAKE_RESPONSE_JSON_SCHEMA,
        temperature: 0.1,
        maxOutputTokens: 1536,
        abortSignal: controller.signal,
      },
    });

    rawText = response.text;
    promptTokens = response.usageMetadata?.promptTokenCount ?? 0;
    outputTokens = response.usageMetadata?.candidatesTokenCount ?? 0;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "AbortError" || error.message.toLowerCase().includes("abort"))
    ) {
      throw new AiIntakeError(
        "TIMEOUT",
        "AI parsing timed out. Please try again or enter your workloads manually below."
      );
    }
    console.error("[TokenTrim] Gemini intake error:", error);
    throw new AiIntakeError(
      "UPSTREAM_ERROR",
      "AI intake is temporarily unavailable. Your text is safe — please fill the manual form below."
    );
  } finally {
    clearTimeout(timeoutHandle);
  }

  if (!rawText || rawText.trim().length === 0) {
    throw new AiIntakeError(
      "INVALID_OUTPUT",
      "AI returned an empty response. Please use the manual form below."
    );
  }

  try {
    const normalized = parseAndNormalizeAiIntake(rawText);
    return {
      ...normalized,
      promptTokens,
      outputTokens,
    };
  } catch (error) {
    console.warn("[TokenTrim] Invalid Gemini JSON payload:", error);
    throw new AiIntakeError(
      "INVALID_OUTPUT",
      "AI output did not match our validation schema. Please review and enter your workloads manually."
    );
  }
}
