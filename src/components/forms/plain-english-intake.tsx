"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { LIMITS } from "@/config/app";
import type {
  ApiErrorResponse,
  IntakeApiResponse,
  WorkloadLineInput,
} from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WorkloadLineCard } from "./workload-line-card";

interface PlainEnglishIntakeProps {
  onReplaceWorkloads: (workloads: WorkloadLineInput[]) => void;
  onAppendWorkloads: (workloads: WorkloadLineInput[]) => void;
}

const EXAMPLE_DESCRIPTION =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export function PlainEnglishIntake({
  onReplaceWorkloads,
  onAppendWorkloads,
}: PlainEnglishIntakeProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [draftWorkloads, setDraftWorkloads] = useState<WorkloadLineInput[] | null>(
    null
  );

  const trimmedLength = description.trim().length;
  const remainingChars = LIMITS.maxIntakeInputChars - description.length;

  const handleParse = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setWarnings([]);

    if (trimmedLength < 10) {
      setErrorMessage(
        "Please describe your workload in at least a short sentence (10+ characters)."
      );
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const data = (await response.json()) as
        | IntakeApiResponse
        | ApiErrorResponse;

      if (!response.ok || "error" in data) {
        const message =
          "error" in data
            ? data.error.message
            : "Could not parse your description. Please use the manual form below.";
        setErrorMessage(message);
        return;
      }

      setDraftWorkloads(data.workloads);
      setWarnings(data.warnings);
    } catch {
      setErrorMessage(
        "Network error while contacting the AI parser. Your text is still here — please enter your workloads manually below."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleDraftChange = (id: string, patch: Partial<WorkloadLineInput>) => {
    setDraftWorkloads((prev) =>
      prev
        ? prev.map((line) => {
            if (line.id !== id) return line;
            const changedKeys = Object.keys(patch);
            return {
              ...line,
              ...patch,
              inferredFields: line.inferredFields?.filter(
                (field) => !changedKeys.includes(field)
              ),
            };
          })
        : null
    );
  };

  const handleDraftRemove = (id: string) => {
    setDraftWorkloads((prev) => {
      if (!prev) return null;
      const next = prev.filter((line) => line.id !== id);
      return next.length > 0 ? next : null;
    });
  };

  const handleConfirmReplace = () => {
    if (!draftWorkloads) return;
    onReplaceWorkloads(draftWorkloads);
    setDraftWorkloads(null);
    setWarnings([]);
  };

  const handleConfirmAppend = () => {
    if (!draftWorkloads) return;
    onAppendWorkloads(draftWorkloads);
    setDraftWorkloads(null);
    setWarnings([]);
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <CardTitle className="text-base">
              Describe your workload in plain English
            </CardTitle>
            <Badge variant="secondary" className="text-[11px]">
              Optional AI Assist
            </Badge>
          </div>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            onClick={() => setDescription(EXAMPLE_DESCRIPTION)}
          >
            Try example
          </Button>
        </div>
        <CardDescription>
          Gemini extracts structured draft lines and marks every estimated field
          for your review. It never calculates costs or recommendations — all
          math runs deterministically.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleParse} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="plain-english-input" className="sr-only">
              Plain-English workload description
            </Label>
            <Textarea
              id="plain-english-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={LIMITS.maxIntakeInputChars}
              placeholder={`e.g. "${EXAMPLE_DESCRIPTION}"`}
              disabled={isLoading}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                You will review and edit every extracted field before any cost
                calculation runs.
              </span>
              <span
                className={`font-mono tabular-nums ${
                  remainingChars < 150 ? "text-amber-700" : ""
                }`}
              >
                {description.length} / {LIMITS.maxIntakeInputChars}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={isLoading || trimmedLength === 0}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Parsing workload...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Parse with AI
                </>
              )}
            </Button>
            {description.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDescription("");
                  setErrorMessage(null);
                }}
                disabled={isLoading}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear text
              </Button>
            ) : null}
          </div>
        </form>

        {/* Graceful fallback alert — manual form remains 100% usable below */}
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-medium">Falling back to manual entry</p>
              <p className="text-xs leading-relaxed text-amber-800">
                {errorMessage}
              </p>
            </div>
          </div>
        ) : null}

        {/* Mandatory Review & Edit Step before anything enters the analyzer */}
        {draftWorkloads ? (
          <div className="space-y-4 border-t border-border pt-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  Review extracted workloads ({draftWorkloads.length})
                </h4>
                <p className="text-xs text-muted-foreground">
                  Fields marked <strong className="text-amber-800">Inferred</strong>{" "}
                  were estimated by AI. Edit them now or after applying.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleConfirmReplace}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Replace list
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleConfirmAppend}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Append
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDraftWorkloads(null);
                    setWarnings([]);
                  }}
                >
                  Discard
                </Button>
              </div>
            </div>

            {warnings.length > 0 ? (
              <div className="space-y-1 rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                {warnings.map((warning, idx) => (
                  <p key={idx}>• {warning}</p>
                ))}
              </div>
            ) : null}

            <div className="space-y-4">
              {draftWorkloads.map((line, index) => (
                <WorkloadLineCard
                  key={line.id}
                  workload={line}
                  index={index}
                  canRemove={draftWorkloads.length > 1}
                  onChange={handleDraftChange}
                  onRemove={handleDraftRemove}
                  mode="review"
                />
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
