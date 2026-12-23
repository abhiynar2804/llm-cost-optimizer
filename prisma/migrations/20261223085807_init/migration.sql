-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "pricingVersion" TEXT NOT NULL,
    "currentMonthlyUsd" DOUBLE PRECISION NOT NULL,
    "optimizedMonthlyUsd" DOUBLE PRECISION NOT NULL,
    "monthlySavingsUsd" DOUBLE PRECISION NOT NULL,
    "annualSavingsUsd" DOUBLE PRECISION NOT NULL,
    "committedCapacitySavingsUsd" DOUBLE PRECISION NOT NULL,
    "leverBreakdownJson" JSONB NOT NULL,
    "resultsSnapshotJson" JSONB NOT NULL,
    "isEfficient" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkloadLine" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "provider" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "requestsPerMonth" INTEGER NOT NULL,
    "avgInputTokens" INTEGER NOT NULL,
    "avgOutputTokens" INTEGER NOT NULL,
    "taskType" TEXT NOT NULL,
    "qualityRequirement" TEXT NOT NULL,
    "repeatedPrefixPct" DOUBLE PRECISION NOT NULL,
    "batchEligiblePct" DOUBLE PRECISION NOT NULL,
    "wasAiInferred" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "WorkloadLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "reportId" TEXT,
    "email" TEXT NOT NULL,
    "companyName" TEXT,
    "role" TEXT,
    "monthlySpendBand" TEXT,
    "intent" TEXT NOT NULL DEFAULT 'save_report',
    "emailSent" BOOLEAN NOT NULL DEFAULT false,
    "emailSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceAlert" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "trackedModelsJson" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiUsageDaily" (
    "id" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "requestCount" INTEGER NOT NULL DEFAULT 0,
    "estimatedInputTokens" INTEGER NOT NULL DEFAULT 0,
    "estimatedOutputTokens" INTEGER NOT NULL DEFAULT 0,
    "estimatedCostUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiUsageDaily_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Report_slug_key" ON "Report"("slug");

-- CreateIndex
CREATE INDEX "Report_createdAt_idx" ON "Report"("createdAt");

-- CreateIndex
CREATE INDEX "WorkloadLine_reportId_idx" ON "WorkloadLine"("reportId");

-- CreateIndex
CREATE INDEX "Lead_email_idx" ON "Lead"("email");

-- CreateIndex
CREATE INDEX "Lead_reportId_idx" ON "Lead"("reportId");

-- CreateIndex
CREATE INDEX "Lead_createdAt_idx" ON "Lead"("createdAt");

-- CreateIndex
CREATE INDEX "PriceAlert_leadId_idx" ON "PriceAlert"("leadId");

-- CreateIndex
CREATE INDEX "PriceAlert_active_idx" ON "PriceAlert"("active");

-- CreateIndex
CREATE UNIQUE INDEX "AiUsageDaily_dateKey_key" ON "AiUsageDaily"("dateKey");

-- AddForeignKey
ALTER TABLE "WorkloadLine" ADD CONSTRAINT "WorkloadLine_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceAlert" ADD CONSTRAINT "PriceAlert_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
