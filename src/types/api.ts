import type { CostAnalysisResult, WorkloadLineInput } from "./workload";

export type ApiErrorCode =
  | "RATE_LIMITED"
  | "VALIDATION_ERROR"
  | "AI_UNAVAILABLE"
  | "DAILY_CAP_REACHED"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export interface IntakeApiResponse {
  workloads: WorkloadLineInput[];
  warnings: string[];
}

export interface CreateReportApiResponse {
  slug: string;
  reportUrl: string;
  emailSent: boolean;
  summary: {
    currentMonthlyUsd: number;
    optimizedMonthlyUsd: number;
    monthlySavingsUsd: number;
    annualSavingsUsd: number;
  };
}

/** Public report shape — strictly excludes email, companyName, role, and spendBand. */
export interface PublicReportDto {
  slug: string;
  pricingVersion: string;
  createdAt: string;
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  committedCapacitySavingsUsd: number;
  isEfficient: boolean;
  workloads: Omit<WorkloadLineInput, "inferredFields" | "confidenceNote">[];
  results: CostAnalysisResult;
}

export interface CreateAlertApiResponse {
  subscribed: boolean;
}
