import { ImageResponse } from "next/og";
import { APP_CONFIG } from "@/config/app";
import { getPublicReportBySlug } from "@/lib/db/report-queries";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "TokenTrim LLM Cost Optimization Report";

function formatUsdWhole(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Dynamically generated 1200x630 Open Graph preview image for `/report/[slug]`.
 * Zero PII — displays only public cost figures, workload count, and brand mark.
 */
export default async function OpenGraphImage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  let report = null;
  try {
    report = await getPublicReportBySlug(slug);
  } catch {
    report = null;
  }

  const headline = report
    ? report.isEfficient
      ? "Already Well-Optimized"
      : `${formatUsdWhole(report.annualSavingsUsd)}/yr`
    : "LLM Cost Audit";

  const subline = report
    ? report.isEfficient
      ? `List-price savings under $50/mo across ${report.workloads.length} workload(s).`
      : `Potential annual savings (${formatUsdWhole(report.currentMonthlyUsd)}/mo → ${formatUsdWhole(report.optimizedMonthlyUsd)}/mo)`
    : "Deterministic multi-provider savings with zero double-counting.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "system-ui, sans-serif",
          borderTop: "12px solid #047857",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "#047857",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 700,
              }}
            >
              T
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{ fontSize: "26px", fontWeight: 700, color: "#0f172a" }}
              >
                {APP_CONFIG.name}
              </span>
              <span style={{ fontSize: "15px", color: "#64748b" }}>
                by {APP_CONFIG.parentBrand}
              </span>
            </div>
          </div>

          <div
            style={{
              background: "#ecfdf5",
              color: "#065f46",
              border: "1px solid #a7f3d0",
              borderRadius: "999px",
              padding: "8px 18px",
              fontSize: "16px",
              fontWeight: 600,
            }}
          >
            Zero Double-Counting
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <span
            style={{
              fontSize: "20px",
              fontWeight: 600,
              color: "#047857",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            {report?.isEfficient ? "Stack Status" : "Estimated Annual Savings"}
          </span>
          <span
            style={{
              fontSize: "86px",
              fontWeight: 800,
              color: "#0f172a",
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
            }}
          >
            {headline}
          </span>
          <span style={{ fontSize: "26px", color: "#475569" }}>{subline}</span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #e2e8f0",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#64748b",
          }}
        >
          <span>6 Providers · 18 Verified Models · No Login Required</span>
          <span>
            {report ? `Pricing v${report.pricingVersion}` : "tokentrim"}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
