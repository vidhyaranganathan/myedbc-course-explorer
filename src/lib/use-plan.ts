"use client";

import { useSyncExternalStore } from "react";
import { emptyPlan, parsePlan, type Plan } from "./plan";

const STORAGE_KEY = "bc-course-finder:plan";

interface Snapshot {
  plan: Plan;
  /** False when the browser refused to store it, so it will be lost when the page closes. */
  saved: boolean;
}

const serverSnapshot: Snapshot = { plan: emptyPlan, saved: true };
let snapshot: Snapshot | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): Snapshot {
  if (!snapshot) {
    try {
      snapshot = { plan: parsePlan(window.localStorage.getItem(STORAGE_KEY)), saved: true };
    } catch {
      snapshot = { plan: emptyPlan, saved: false };
    }
  }
  return snapshot;
}

function emit() {
  listeners.forEach((l) => l());
}

// Another tab changed the plan (key is null when all storage was cleared).
function onStorage(e: StorageEvent) {
  if (e.key !== STORAGE_KEY && e.key !== null) return;
  snapshot = null;
  emit();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("storage", onStorage);
      snapshot = null; // Re-read next time, in case it changed while nobody was listening.
    }
  };
}

export function updatePlan(change: (plan: Plan) => Plan) {
  const plan = change(getSnapshot().plan);
  let saved = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
  } catch {
    saved = false;
  }
  snapshot = { plan, saved };
  emit();
}

/** The student's course list, kept in this browser only. */
export function usePlan(): Snapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}
