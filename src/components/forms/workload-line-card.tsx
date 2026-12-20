"use client";

import { Copy, Info, Trash2 } from "lucide-react";
import {
  PROVIDER_CATALOG,
  getDefaultModelForProvider,
  getModelsByProvider,
} from "@/lib/pricing/models";
import {
  MODEL_TIER_LABELS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  type ProviderId,
  type QualityRequirement,
  type TaskType,
  type WorkloadLineInput,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { InferredBadge } from "./inferred-badge";

interface WorkloadLineCardProps {
  workload: WorkloadLineInput;
  index: number;
  canRemove: boolean;
  onChange: (id: string, patch: Partial<WorkloadLineInput>) => void;
  onDuplicate?: (id: string) => void;
  onRemove: (id: string) => void;
  mode?: "editor" | "review";
}

const TASK_TYPE_ENTRIES = Object.entries(TASK_TYPE_LABELS) as [TaskType, string][];
const QUALITY_ENTRIES = Object.entries(QUALITY_REQUIREMENT_LABELS) as [
  QualityRequirement,
  string,
][];

function formatNumberHint(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0";
  return new Intl.NumberFormat("en-US").format(value);
}

export function WorkloadLineCard({
  workload,
  index,
  canRemove,
  onChange,
  onDuplicate,
  onRemove,
  mode = "editor",
}: WorkloadLineCardProps) {
  const providerModels = getModelsByProvider(workload.provider);
  const idPrefix = `${mode}-${workload.id}`;

  const isInferred = (field: string) =>
    Boolean(workload.inferredFields?.includes(field));

  const handleProviderChange = (nextProvider: ProviderId) => {
    const nextModel = getDefaultModelForProvider(nextProvider, "flagship");
    onChange(workload.id, {
      provider: nextProvider,
      modelId: nextModel.id,
    });
  };

  const handleNumericChange = (
    field: "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens",
    raw: string
  ) => {
    const parsed = Math.max(0, Math.floor(Number(raw) || 0));
    onChange(workload.id, { [field]: parsed });
  };

  const totalMonthlyInputTokens =
    workload.requestsPerMonth * workload.avgInputTokens;
  const totalMonthlyOutputTokens =
    workload.requestsPerMonth * workload.avgOutputTokens;

  return (
    <Card
      className={
        mode === "review"
          ? "border-amber-300/80 bg-amber-50/20"
          : "border-border bg-card"
      }
    >
      <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/70 pb-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium text-muted-foreground">
              #{index + 1}
            </span>
            <Label htmlFor={`${idPrefix}-name`} className="sr-only">
              Workload name
            </Label>
            <Input
              id={`${idPrefix}-name`}
              value={workload.name}
              onChange={(e) => onChange(workload.id, { name: e.target.value })}
              placeholder="e.g. Support chatbot, Nightly ticket tagger"
              maxLength={100}
              className="h-8 max-w-sm border-transparent bg-transparent px-1.5 text-sm font-semibold shadow-none hover:border-border focus-visible:border-input focus-visible:bg-card"
            />
            <InferredBadge visible={isInferred("name")} />
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatNumberHint(totalMonthlyInputTokens)} input tokens/mo ·{" "}
            {formatNumberHint(totalMonthlyOutputTokens)} output tokens/mo
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onDuplicate ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onDuplicate(workload.id)}
              aria-label={`Duplicate workload ${index + 1}`}
              title="Duplicate workload"
            >
              <Copy className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onRemove(workload.id)}
            disabled={!canRemove}
            aria-label={`Remove workload ${index + 1}`}
            title={canRemove ? "Remove workload" : "At least one workload is required"}
          >
            <Trash2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        {/* Provider & Model row */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor={`${idPrefix}-provider`}>Provider</Label>
              <InferredBadge visible={isInferred("provider")} />
            </div>
            <Select
              id={`${idPrefix}-provider`}
              value={workload.provider}
              onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            >
              {PROVIDER_CATALOG.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.displayName}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor={`${idPrefix}-model`}>Current model</Label>
              <InferredBadge visible={isInferred("modelId")} />
            </div>
            <Select
              id={`${idPrefix}-model`}
              value={workload.modelId}
              onChange={(e) => onChange(workload.id, { modelId: e.target.value })}
            >
              {providerModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.displayName} ({MODEL_TIER_LABELS[model.tier]})
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Volume & token counts */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor={`${idPrefix}-requests`}>Requests / month</Label>
              <InferredBadge visible={isInferred("requestsPerMonth")} />
            </div>
            <Input
              id={`${idPrefix}-requests`}
              type="number"
              min={1}
              max={100000000}
              inputMode="numeric"
              className="tabular-nums"
              value={workload.requestsPerMonth || ""}
              onChange={(e) =>
                handleNumericChange("requestsPerMonth", e.target.value)
              }
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor={`${idPrefix}-in-tokens`}>Avg input tokens</Label>
              <InferredBadge visible={isInferred("avgInputTokens")} />
            </div>
            <Input
              id={`${idPrefix}-in-tokens`}
              type="number"
              min={1}
              max={2000000}
              inputMode="numeric"
              className="tabular-nums"
              value={workload.avgInputTokens || ""}
              onChange={(e) =>
                handleNumericChange("avgInputTokens", e.target.value)
              }
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor={`${idPrefix}-out-tokens`}>Avg output tokens</Label>
              <InferredBadge visible={isInferred("avgOutputTokens")} />
            </div>
            <Input
              id={`${idPrefix}-out-tokens`}
              type="number"
              min={0}
              max={2000000}
              inputMode="numeric"
              className="tabular-nums"
              value={workload.avgOutputTokens}
              onChange={(e) =>
                handleNumericChange("avgOutputTokens", e.target.value)
              }
            />
          </div>
        </div>

        {/* Task type & Quality requirement */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor={`${idPrefix}-task`}>Task type</Label>
              <InferredBadge visible={isInferred("taskType")} />
            </div>
            <Select
              id={`${idPrefix}-task`}
              value={workload.taskType}
              onChange={(e) =>
                onChange(workload.id, { taskType: e.target.value as TaskType })
              }
            >
              {TASK_TYPE_ENTRIES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor={`${idPrefix}-quality`}>Quality requirement</Label>
              <InferredBadge visible={isInferred("qualityRequirement")} />
            </div>
            <Select
              id={`${idPrefix}-quality`}
              value={workload.qualityRequirement}
              onChange={(e) =>
                onChange(workload.id, {
                  qualityRequirement: e.target.value as QualityRequirement,
                })
              }
            >
              {QUALITY_ENTRIES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Prompt caching & Batch sliders */}
        <div className="grid gap-6 border-t border-border/70 pt-5 sm:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Label htmlFor={`${idPrefix}-prefix`}>
                  Repeated prompt prefix
                </Label>
                <InferredBadge visible={isInferred("repeatedPrefixPct")} />
              </div>
              <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {workload.repeatedPrefixPct}%
              </span>
            </div>
            <Slider
              id={`${idPrefix}-prefix`}
              min={0}
              max={100}
              step={5}
              value={workload.repeatedPrefixPct}
              onValueChange={(value) =>
                onChange(workload.id, { repeatedPrefixPct: value })
              }
              aria-label="Repeated prompt prefix percentage"
            />
            <p className="text-xs text-muted-foreground">
              Share of input tokens that stay identical (system prompt, shared
              docs). Used for prompt caching math.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Label htmlFor={`${idPrefix}-batch`}>
                  Batch-eligible traffic (24h)
                </Label>
                <InferredBadge visible={isInferred("batchEligiblePct")} />
              </div>
              <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {workload.batchEligiblePct}%
              </span>
            </div>
            <Slider
              id={`${idPrefix}-batch`}
              min={0}
              max={100}
              step={5}
              value={workload.batchEligiblePct}
              onValueChange={(value) =>
                onChange(workload.id, { batchEligiblePct: value })
              }
              aria-label="Batch-eligible traffic percentage"
            />
            <p className="text-xs text-muted-foreground">
              Share of requests that can wait up to 24 hours (nightly jobs,
              offline tagging, evals).
            </p>
          </div>
        </div>

        {/* AI confidence note */}
        {workload.wasAiInferred && workload.confidenceNote ? (
          <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{workload.confidenceNote}</span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
