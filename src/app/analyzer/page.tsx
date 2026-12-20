import { PageContainer } from "@/components/layout/page-container";
import { AnalyzerWorkspace } from "@/components/forms/analyzer-workspace";

export const metadata = {
  title: "Workload Analyzer",
  description:
    "Describe your LLM workloads in plain English or enter them manually across 6 providers to prepare for deterministic cost optimization.",
};

export default function AnalyzerPage() {
  return (
    <PageContainer className="py-10 sm:py-14">
      <AnalyzerWorkspace />
    </PageContainer>
  );
}
