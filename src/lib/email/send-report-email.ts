import { Resend } from "resend";
import { APP_CONFIG } from "@/config/app";

export interface SendReportEmailInput {
  to: string;
  reportUrl: string;
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  isEfficient: boolean;
}

export interface SendEmailResult {
  sent: boolean;
  reason?: "not_configured" | "send_failed";
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY?.trim();
  return Boolean(key && key.length > 0);
}

/**
 * Sends a transactional email containing the shareable TokenTrim report link.
 * Gracefully degrades (returns `{ sent: false }`) if Resend is unconfigured or
 * temporarily fails, so the user never loses their saved public report URL.
 */
export async function sendReportEmail(
  input: SendReportEmailInput
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn(
      "[TokenTrim] RESEND_API_KEY not configured; skipping transactional report email."
    );
    return { sent: false, reason: "not_configured" };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    `${APP_CONFIG.name} <onboarding@resend.dev>`;

  const subject = input.isEfficient
    ? `Your ${APP_CONFIG.name} LLM Cost Audit — Already Well-Optimized`
    : `Your ${APP_CONFIG.name} Report: Save ${formatMoney(input.annualSavingsUsd)}/yr on LLM Spend`;

  const headlineText = input.isEfficient
    ? `Good news — your stack is already running efficiently (estimated savings under $50/month).`
    : `Your audit identified ${formatMoney(input.monthlySavingsUsd)}/month (${formatMoney(input.annualSavingsUsd)}/year) in list-price savings.`;

  const html = `
<!doctype html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 32px 16px;">
    <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 32px;">
      <p style="margin: 0 0 8px; font-size: 13px; font-weight: 600; color: #047857;">${APP_CONFIG.name} by ${APP_CONFIG.parentBrand}</p>
      <h1 style="margin: 0 0 12px; font-size: 22px; line-height: 1.3;">Your LLM Cost Optimization Report</h1>
      <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">${headlineText}</p>
      <table style="width: 100%; border-collapse: collapse; margin: 0 0 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; color: #475569;">Current / mo</td>
          <td style="padding: 12px 16px; font-size: 14px; font-weight: 700; text-align: right;">${formatMoney(input.currentMonthlyUsd)}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; color: #475569; border-top: 1px solid #e2e8f0;">Optimized / mo</td>
          <td style="padding: 12px 16px; font-size: 14px; font-weight: 700; text-align: right; border-top: 1px solid #e2e8f0;">${formatMoney(input.optimizedMonthlyUsd)}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; font-size: 12px; color: #065f46; font-weight: 600; border-top: 1px solid #e2e8f0;">Monthly savings</td>
          <td style="padding: 12px 16px; font-size: 14px; font-weight: 700; color: #047857; text-align: right; border-top: 1px solid #e2e8f0;">${formatMoney(input.monthlySavingsUsd)}</td>
        </tr>
      </table>
      <a href="${input.reportUrl}" style="display: inline-block; background: #047857; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 20px; border-radius: 6px;">View shareable report</a>
      <p style="margin: 24px 0 0; font-size: 12px; line-height: 1.5; color: #64748b;">
        Privacy note: Your email address and company name are stripped from the public report URL so you can share it safely with your team.
      </p>
    </div>
  </body>
</html>`.trim();

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: input.to,
      subject,
      html,
    });
    if (error) {
      console.error("[TokenTrim] Resend send error:", error);
      return { sent: false, reason: "send_failed" };
    }
    return { sent: true };
  } catch (error) {
    console.error("[TokenTrim] Resend unexpected error:", error);
    return { sent: false, reason: "send_failed" };
  }
}
