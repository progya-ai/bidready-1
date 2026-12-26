import type { Activity, AppState } from "./types";
import {
  extractRequirements,
  matchRequirements,
  parseOpportunityMetadata,
} from "./engine";
import { createSeedState } from "./seed";

export const STORAGE_KEY = "bidready:v1";
const MAX_ACTIVITY = 50;

export function buildFreshSeedState(): AppState {
  return createSeedState(
    extractRequirements,
    matchRequirements,
    parseOpportunityMetadata
  );
}

function isValidState(value: unknown): value is AppState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.version === 1 &&
    typeof candidate.actingAs === "string" &&
    Boolean(candidate.opportunity) &&
    typeof candidate.opportunity === "object" &&
    Array.isArray(candidate.requirements) &&
    Array.isArray(candidate.evidence) &&
    Array.isArray(candidate.sections) &&
    Array.isArray(candidate.activity)
  );
}

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildFreshSeedState();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidState(parsed)) return buildFreshSeedState();
    return parsed;
  } catch {
    return buildFreshSeedState();
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function appendActivity(
  existing: Activity[],
  actor: string,
  action: string
): Activity[] {
  const entry: Activity = {
    at: new Date().toISOString(),
    actor,
    action,
  };
  return [entry, ...existing].slice(0, MAX_ACTIVITY);
}
