import { createHash } from "node:crypto";

type StableJsonValue =
  | null
  | boolean
  | number
  | string
  | StableJsonValue[]
  | { [key: string]: StableJsonValue };

function normalizeNumber(value: number) {
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    return null;
  }
  return value;
}

export function normalizeStableJsonValue(value: unknown): StableJsonValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return normalizeNumber(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeStableJsonValue(item));
  }

  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const normalized: Record<string, StableJsonValue> = {};

  for (const key of Object.keys(record).sort()) {
    const item = record[key];
    if (typeof item === "undefined") continue;
    normalized[key] = normalizeStableJsonValue(item);
  }

  return normalized;
}

export function stableStringify(value: unknown) {
  return JSON.stringify(normalizeStableJsonValue(value));
}

export function stableHash(value: unknown) {
  return createHash("sha256")
    .update(stableStringify(value))
    .digest("hex");
}
