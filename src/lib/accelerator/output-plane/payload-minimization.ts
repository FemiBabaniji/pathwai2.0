export const FORBIDDEN_OUTPUT_PAYLOAD_KEYS = new Set([
  "rawPayload",
  "rawPayloadRef",
  "customerRawPayload",
  "customerRawPayloadRef",
  "normalizedPayload",
  "canonicalFields",
  "derivedFields",
  "raw_payload",
  "raw_payload_ref",
  "customer_raw_payload",
  "customer_raw_payload_ref",
  "normalized_payload",
  "canonical_fields",
  "derived_fields",
]);

export function assertOutputPayloadDataMinimized(
  value: unknown,
  options: {
    label: string;
    path?: string;
  },
) {
  const path = options.path ?? "$";
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((entry, index) => assertOutputPayloadDataMinimized(entry, {
      label: options.label,
      path: `${path}[${index}]`,
    }));
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    if (FORBIDDEN_OUTPUT_PAYLOAD_KEYS.has(key)) {
      throw new Error(`${options.label} cannot expose customer data boundary field ${path}.${key}.`);
    }
    assertOutputPayloadDataMinimized(entry, {
      label: options.label,
      path: `${path}.${key}`,
    });
  }
}
