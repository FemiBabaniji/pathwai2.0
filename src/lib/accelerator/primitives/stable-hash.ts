import { createHash } from "node:crypto";

export function stableAcceleratorStringify(value: unknown): string {
  if (value == null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableAcceleratorStringify).join(",")}]`;

  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableAcceleratorStringify(record[key])}`)
    .join(",")}}`;
}

export function hashAcceleratorPrimitiveValue(value: unknown) {
  return createHash("sha256").update(stableAcceleratorStringify(value)).digest("hex");
}

