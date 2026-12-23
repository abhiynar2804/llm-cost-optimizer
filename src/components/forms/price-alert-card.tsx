"use client";

import { useState } from "react";
import { Bell, CheckCircle2, Loader2 } from "lucide-react";
import type { ApiErrorResponse, CreateAlertApiResponse } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PriceAlertCardProps {
  trackedModels: string[];
  reportSlug?: string;
}

export function PriceAlertCard({
  trackedModels,
  reportSlug,
}: PriceAlertCardProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          trackedModels,
          reportSlug,
        }),
      });
      const data = (await response.json()) as
        | CreateAlertApiResponse
        | ApiErrorResponse;
      if (!response.ok || "error" in data) {
        setError(
          "error" in data ? data.error.message : "Unable to subscribe right now."
        );
        return;
      }
      setSubscribed(true);
    } catch {
      setError("Network error while subscribing.");
    } finally {
      setLoading(false);
    }
  };

  if (subscribed) {
    return (
      <div className="inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
        <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
        Subscribed to price-drop alerts for your stack.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center"
    >
      <Label htmlFor="price-alert-email" className="sr-only">
        Email for price-drop alerts
      </Label>
      <Input
        id="price-alert-email"
        type="email"
        required
        placeholder="you@company.com"
        className="h-9 sm:w-56"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={loading}
      />
      <Button type="submit" size="sm" disabled={loading || !email.trim()}>
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Bell className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        Notify me
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
}
