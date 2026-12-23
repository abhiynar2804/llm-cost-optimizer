"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ShareBarProps {
  url: string;
  annualSavingsUsd: number;
  isEfficient: boolean;
}

export function ShareBar({ url, annualSavingsUsd, isEfficient }: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in non-secure contexts
    }
  };

  const shareText = isEfficient
    ? "Audited our LLM stack with TokenTrim — turns out it's already well-optimized with zero fake savings."
    : `Just audited our LLM API stack with TokenTrim and found $${Math.round(annualSavingsUsd).toLocaleString("en-US")}/year in non-double-counted savings:`;

  const xShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Copied link
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy report link
          </>
        )}
      </Button>
      <Button asChild variant="outline" size="sm">
        <a href={xShareUrl} target="_blank" rel="noopener noreferrer">
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          Share on X
        </a>
      </Button>
      <Button asChild variant="ghost" size="sm">
        <a href={url} target="_blank" rel="noopener noreferrer">
          Open public page
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </Button>
    </div>
  );
}
