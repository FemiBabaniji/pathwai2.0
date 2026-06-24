export const ACCELERATOR_PRIMITIVE_TIME_SCHEMA = "accelerator.primitive_time_markers";
export const ACCELERATOR_PRIMITIVE_TIME_VERSION = 1;

export type AcceleratorPrimitiveTimeMarkers = {
  schema: typeof ACCELERATOR_PRIMITIVE_TIME_SCHEMA;
  version: typeof ACCELERATOR_PRIMITIVE_TIME_VERSION;
  occurredAt: string | null;
  acceptedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  indexedAt: string | null;
  embeddedAt: string | null;
  advertisedAt: string | null;
};

export function buildAcceleratorPrimitiveTimeMarkers(args: Partial<Omit<
  AcceleratorPrimitiveTimeMarkers,
  "schema" | "version"
>> = {}): AcceleratorPrimitiveTimeMarkers {
  return {
    schema: ACCELERATOR_PRIMITIVE_TIME_SCHEMA,
    version: ACCELERATOR_PRIMITIVE_TIME_VERSION,
    occurredAt: args.occurredAt ?? null,
    acceptedAt: args.acceptedAt ?? null,
    startedAt: args.startedAt ?? null,
    completedAt: args.completedAt ?? null,
    indexedAt: args.indexedAt ?? null,
    embeddedAt: args.embeddedAt ?? null,
    advertisedAt: args.advertisedAt ?? null,
  };
}

function parseTime(value: string | null) {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function compareAcceleratorRetrievalTimes(args: {
  occurredAt?: string | null;
  indexedAt?: string | null;
  embeddedAt?: string | null;
  advertisedAt?: string | null;
}) {
  const occurred = parseTime(args.occurredAt ?? null);
  const indexed = parseTime(args.indexedAt ?? null);
  const embedded = parseTime(args.embeddedAt ?? null);
  const advertised = parseTime(args.advertisedAt ?? null);
  const freshnessWarnings = [
    occurred != null && indexed != null && indexed < occurred ? "projection_indexed_before_event" : null,
    indexed == null ? "projection_not_indexed" : null,
    embedded == null ? "vector_not_embedded" : null,
    advertised != null && indexed != null && advertised < indexed ? "mcp_advertised_before_projection" : null,
  ].filter((warning): warning is string => Boolean(warning));

  return {
    rankOccurredAt: args.occurredAt ?? null,
    rankIndexedAt: args.indexedAt ?? null,
    fresh: freshnessWarnings.length === 0,
    freshnessWarnings,
  };
}
