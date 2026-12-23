"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Mail, PhoneCall, ShieldCheck } from "lucide-react";
import {
  MONTHLY_SPEND_BAND_LABELS,
  type ApiErrorResponse,
  type CreateReportApiResponse,
  type MonthlySpendBand,
  type WorkloadLineInput,
} from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { ShareBar } from "@/components/dashboard/share-bar";

interface LeadCaptureCardProps {
  workloads: WorkloadLineInput[];
  annualSavingsUsd: number;
  qualifiesForMeterlineCall: boolean;
  isEfficient: boolean;
}

const SPEND_BAND_ENTRIES = Object.entries(MONTHLY_SPEND_BAND_LABELS) as [
  MonthlySpendBand,
  string,
][];

export function LeadCaptureCard({
  workloads,
  annualSavingsUsd,
  qualifiesForMeterlineCall,
  isEfficient,
}: LeadCaptureCardProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedReport, setSavedReport] = useState<CreateReportApiResponse | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          companyName: companyName.trim() || undefined,
          role: role.trim() || undefined,
          monthlySpendBand: monthlySpendBand || undefined,
          intent: qualifiesForMeterlineCall ? "meterline_call" : "save_report",
          workloads,
        }),
      });

      const data = (await response.json()) as
        | CreateReportApiResponse
        | ApiErrorResponse;

      if (!response.ok || "error" in data) {
        setError(
          "error" in data
            ? data.error.message
            : "Could not save your report. Please try again."
        );
        return;
      }

      setSavedReport(data);
    } catch {
      setError("Network error while saving report. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (savedReport) {
    return (
      <Card
        id="save-report"
        className="border-emerald-300 bg-emerald-50/40"
      >
        <CardHeader>
          <div className="flex items-center gap-2 text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
            <CardTitle className="text-base">
              Report saved — ready to share
            </CardTitle>
          </div>
          <CardDescription className="text-emerald-900/80">
            {savedReport.emailSent
              ? "We emailed a copy of this link to your inbox."
              : "Your public link is ready below (transactional email is currently disabled or unavailable)."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border border-emerald-200 bg-card px-3 py-2 font-mono text-xs text-foreground break-all">
            {savedReport.reportUrl}
          </div>
          <ShareBar
            url={savedReport.reportUrl}
            annualSavingsUsd={savedReport.summary.annualSavingsUsd}
            isEfficient={isEfficient}
          />
          <p className="text-[11px] text-emerald-900/75">
            Privacy verified: Your email and company name are stripped from the
            public URL and Open Graph preview image.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card id="save-report" className="border-primary/25 bg-card">
      <CardHeader>
        <div className="flex items-center gap-2">
          {qualifiesForMeterlineCall ? (
            <PhoneCall className="h-4 w-4 text-primary" aria-hidden="true" />
          ) : (
            <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
          )}
          <CardTitle className="text-base">
            {qualifiesForMeterlineCall
              ? "Save this report & request a Meterline savings review"
              : "Email me this report & get a shareable public link"}
          </CardTitle>
        </div>
        <CardDescription>
          {qualifiesForMeterlineCall
            ? `Save your $${Math.round(annualSavingsUsd).toLocaleString("en-US")}/year audit and get a shareable link. Our team can follow up on Meterline committed capacity.`
            : "We'll create a permanent privacy-safe link you can share with your team—with a dynamic social preview card."}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lead-email">Work email *</Label>
              <Input
                id="lead-email"
                type="email"
                required
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-company">Company (optional, kept private)</Label>
              <Input
                id="lead-company"
                type="text"
                maxLength={120}
                placeholder="Acme Inc."
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-role">Role (optional)</Label>
              <Input
                id="lead-role"
                type="text"
                maxLength={80}
                placeholder="CTO, Founding Engineer, VP Eng..."
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-spend-band">Monthly LLM spend (optional)</Label>
              <Select
                id="lead-spend-band"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value)}
                disabled={isSubmitting}
              >
                <option value="">Select a band</option>
                {SPEND_BAND_ENTRIES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {error ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          ) : null}

          <div className="flex flex-col justify-between gap-3 pt-1 sm:flex-row sm:items-center">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Email &amp; company name are never shown on public report links.
            </p>
            <Button type="submit" disabled={isSubmitting || !email.trim()}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving report...
                </>
              ) : qualifiesForMeterlineCall ? (
                "Save & get shareable link"
              ) : (
                "Email & create share link"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
