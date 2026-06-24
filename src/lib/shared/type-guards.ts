/**
 * Returns true if `value` is a plain object (excluding arrays and null).
 * Use this when narrowing JSONB shapes or anything-typed inputs to a
 * `Record<string, unknown>` before further property access.
 */
export function isNonArrayRecord(
  value: unknown,
): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
