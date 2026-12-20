import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface InferredBadgeProps {
  visible: boolean;
}

export function InferredBadge({ visible }: InferredBadgeProps) {
  if (!visible) return null;
  return (
    <Badge
      variant="inferred"
      className="px-1.5 py-0 text-[10px] font-semibold uppercase tracking-wide"
      title="Estimated by AI from your plain-English description. Edit to confirm."
    >
      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
      Inferred
    </Badge>
  );
}
