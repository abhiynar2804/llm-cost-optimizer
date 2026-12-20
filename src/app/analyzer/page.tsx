import Link from "next/link";
import { ArrowLeft, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageContainer } from "@/components/layout/page-container";

export const metadata = {
  title: "Workload Analyzer",
};

export default function AnalyzerPlaceholderPage() {
  return (
    <PageContainer size="narrow" className="py-16">
      <Card>
        <CardHeader>
          <div className="mb-3 flex items-center gap-2">
            <Badge variant="secondary">Phase 3 Pending</Badge>
          </div>
          <div className="flex items-center gap-2.5">
            <Wrench className="h-5 w-5 text-primary" aria-hidden="true" />
            <CardTitle>Workload Analyzer — Foundation Ready</CardTitle>
          </div>
          <CardDescription>
            The manual multi-line workload form and plain-English Gemini intake
            will be implemented here in Phase 3, followed by the deterministic
            cost engine in Phase 4.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to overview
            </Link>
          </Button>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
