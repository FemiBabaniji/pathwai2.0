import {
  ANALYTICS_HEALTH_EVENT_TYPES,
} from "./metric-definitions";

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function roundPercent(value: number) {
  return roundTo(clamp(value, 0, 1), 4);
}

export function average(values: readonly number[]) {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function median(values: readonly number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const midpoint = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[midpoint - 1]! + sorted[midpoint]!) / 2;
  }
  return sorted[midpoint] ?? null;
}

export function rate(numerator: number, denominator: number) {
  if (denominator <= 0) return 0;
  return roundPercent(numerator / denominator);
}

export function nullableRate(numerator: number, denominator: number) {
  if (denominator <= 0) return null;
  return roundPercent(numerator / denominator);
}

export function weightedAverage(parts: ReadonlyArray<readonly [number | null, number]>) {
  let numerator = 0;
  let denominator = 0;

  for (const [value, weight] of parts) {
    if (value === null || Number.isNaN(value)) continue;
    numerator += value * weight;
    denominator += weight;
  }

  if (denominator <= 0) return null;
  return numerator / denominator;
}

export function readDateMs(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function hoursBetween(startAt: string | null | undefined, endAt: string | null | undefined) {
  const startMs = readDateMs(startAt);
  const endMs = readDateMs(endAt);
  if (startMs === null || endMs === null || endMs < startMs) return null;
  return (endMs - startMs) / (60 * 60 * 1000);
}

export function daysBetween(startAt: string | null | undefined, endAt: string | null | undefined) {
  const startMs = readDateMs(startAt);
  const endMs = readDateMs(endAt);
  if (startMs === null || endMs === null || endMs < startMs) return null;
  return (endMs - startMs) / (24 * 60 * 60 * 1000);
}

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

export function buildHourlyRefreshBucket(value?: string | null) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 13);
  }
  return date.toISOString().slice(0, 13);
}

export function isSearchExecutedEventType(eventType: string) {
  return eventType === ANALYTICS_HEALTH_EVENT_TYPES.NETWORK_DIRECTORY_SEARCH_EXECUTED
    || eventType === ANALYTICS_HEALTH_EVENT_TYPES.FOUNDER_NETWORK_QUERY_EXECUTED;
}

export function isMatchViewedEventType(eventType: string) {
  return eventType === ANALYTICS_HEALTH_EVENT_TYPES.NETWORK_DIRECTORY_MATCHES_VIEWED
    || eventType === ANALYTICS_HEALTH_EVENT_TYPES.FOUNDER_NETWORK_MATCHES_VIEWED;
}

export function isMeaningfulProfileUpdateEventType(eventType: string) {
  return eventType === ANALYTICS_HEALTH_EVENT_TYPES.FOUNDER_CONTEXT_SUBMITTED
    || eventType === ANALYTICS_HEALTH_EVENT_TYPES.FOUNDER_PORTAL_UPDATED
    || eventType === ANALYTICS_HEALTH_EVENT_TYPES.PROPOSAL_CONFIRMED
    || eventType === ANALYTICS_HEALTH_EVENT_TYPES.PROPOSAL_REVERTED;
}

export function isCampaignResponseEventType(eventType: string) {
  return eventType === ANALYTICS_HEALTH_EVENT_TYPES.PORTAL_VIEWED
    || isMeaningfulProfileUpdateEventType(eventType)
    || eventType === ANALYTICS_HEALTH_EVENT_TYPES.PROPOSAL_CREATED;
}

export function isCampaignProfileUpdateEventType(eventType: string) {
  return eventType === ANALYTICS_HEALTH_EVENT_TYPES.FOUNDER_PORTAL_UPDATED
    || eventType === ANALYTICS_HEALTH_EVENT_TYPES.PROPOSAL_CONFIRMED
    || eventType === ANALYTICS_HEALTH_EVENT_TYPES.PROPOSAL_REVERTED;
}

