"use client";

import { useCallback, useSyncExternalStore } from "react";
import { createEmptyWorkloadLine } from "@/lib/pricing/defaults";
import { workloadListSchema } from "@/lib/validation";
import type { WorkloadLineInput } from "@/types";

const STORAGE_KEY = "tokentrim:workloads:v1";

// Deterministic server/initial snapshot so SSR and client hydration IDs match identically.
const SERVER_SNAPSHOT: WorkloadLineInput[] = [
  {
    ...createEmptyWorkloadLine(1),
    id: "wl-default-1",
  },
];
let cachedRaw: string | null = null;
let cachedParsed: WorkloadLineInput[] = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedRaw = null;
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getClientSnapshot(): WorkloadLineInput[] {
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = SERVER_SNAPSHOT;
      return cachedParsed;
    }
    const parsedJson: unknown = JSON.parse(raw);
    const validated = workloadListSchema.safeParse(parsedJson);
    cachedParsed = validated.success ? validated.data : SERVER_SNAPSHOT;
    return cachedParsed;
  } catch {
    cachedParsed = SERVER_SNAPSHOT;
    return cachedParsed;
  }
}

function getServerSnapshot(): WorkloadLineInput[] {
  return SERVER_SNAPSHOT;
}

function writeWorkloads(next: WorkloadLineInput[]): void {
  cachedParsed = next;
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  emitChange();
}

function getIsClientSnapshot(): boolean {
  return true;
}

function getIsServerSnapshot(): boolean {
  return false;
}

/**
 * Hydration-safe hook that persists workload lines to `localStorage` using
 * React's `useSyncExternalStore` (zero `setState` in effects, automatic
 * cross-tab sync, and guaranteed SSR hydration match).
 */
export function usePersistedWorkloads() {
  const workloads = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );
  const hasHydrated = useSyncExternalStore(
    () => () => {},
    getIsClientSnapshot,
    getIsServerSnapshot
  );

  const updateWorkload = useCallback(
    (id: string, patch: Partial<WorkloadLineInput>) => {
      const current = getClientSnapshot();
      const next = current.map((item) => {
        if (item.id !== id) return item;
        const updatedFields = Object.keys(patch);
        const remainingInferred = item.inferredFields?.filter(
          (field) => !updatedFields.includes(field)
        );
        return {
          ...item,
          ...patch,
          inferredFields: remainingInferred,
        };
      });
      writeWorkloads(next);
    },
    []
  );

  const addWorkload = useCallback(() => {
    const current = getClientSnapshot();
    writeWorkloads([...current, createEmptyWorkloadLine(current.length + 1)]);
  }, []);

  const duplicateWorkload = useCallback((id: string) => {
    const current = getClientSnapshot();
    const target = current.find((item) => item.id === id);
    if (!target) return;
    const copy: WorkloadLineInput = {
      ...target,
      id: createEmptyWorkloadLine(current.length + 1).id,
      name: target.name
        ? `${target.name} (copy)`
        : `Workload ${current.length + 1}`,
    };
    writeWorkloads([...current, copy]);
  }, []);

  const removeWorkload = useCallback((id: string) => {
    const current = getClientSnapshot();
    if (current.length <= 1) return;
    writeWorkloads(current.filter((item) => item.id !== id));
  }, []);

  const replaceAllWorkloads = useCallback((next: WorkloadLineInput[]) => {
    writeWorkloads(next);
  }, []);

  const appendWorkloads = useCallback((next: WorkloadLineInput[]) => {
    const current = getClientSnapshot();
    writeWorkloads([...current, ...next]);
  }, []);

  const resetWorkloads = useCallback(() => {
    writeWorkloads([createEmptyWorkloadLine(1)]);
  }, []);

  return {
    workloads,
    hasHydrated,
    updateWorkload,
    addWorkload,
    duplicateWorkload,
    removeWorkload,
    replaceAllWorkloads,
    appendWorkloads,
    resetWorkloads,
  };
}
