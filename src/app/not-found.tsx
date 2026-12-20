import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";

export default function NotFound() {
  return (
    <PageContainer size="narrow" className="py-24 text-center">
      <p className="font-mono text-sm font-medium text-primary">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
        Page not found
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        The page or shared report link you are looking for does not exist.
      </p>
      <div className="mt-6">
        <Button asChild>
          <Link href="/">Return home</Link>
        </Button>
      </div>
    </PageContainer>
  );
}
