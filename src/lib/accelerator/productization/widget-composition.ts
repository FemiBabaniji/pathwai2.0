import type {
  AcceleratorTenantWidgetCompositionRecord,
  AcceleratorTenantWidgetOverrideRecord,
  AcceleratorWidgetSet,
  AcceleratorWidgetSetKey,
} from "./schema";
import { composeAcceleratorWidgetSet } from "./widget-set-resolution";
import { resolveAcceleratorWidgetSetInput } from "./widget-sets";

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeVisibility(value: unknown) {
  return value === "visible" || value === "hidden" || value === "operator_only"
    ? value
    : null;
}

function normalizeColumnSpan(value: unknown) {
  return value === 2 || value === 3 || value === 4 || value === 6 ? value : null;
}

function readWidgetOverride(value: unknown): AcceleratorTenantWidgetOverrideRecord | null {
  const record = asRecord(value);
  const widgetId = readString(record?.widgetId);
  if (!record || !widgetId) {
    return null;
  }

  return {
    widgetId: widgetId as AcceleratorTenantWidgetOverrideRecord["widgetId"],
    enabled: typeof record.enabled === "boolean" ? record.enabled : null,
    slot: readString(record.slot) as AcceleratorTenantWidgetOverrideRecord["slot"],
    order: readNumber(record.order),
    isRequired: typeof record.isRequired === "boolean" ? record.isRequired : null,
    defaultVisibility: normalizeVisibility(record.defaultVisibility),
    columnSpan: normalizeColumnSpan(record.columnSpan),
  };
}

function mergeWidgetOverride(
  base: AcceleratorTenantWidgetOverrideRecord | null,
  override: AcceleratorTenantWidgetOverrideRecord | null,
) {
  if (!base) {
    return override;
  }

  if (!override) {
    return base;
  }

  return {
    widgetId: override.widgetId,
    enabled: override.enabled ?? base.enabled ?? null,
    slot: override.slot ?? base.slot ?? null,
    order: override.order ?? base.order ?? null,
    isRequired: override.isRequired ?? base.isRequired ?? null,
    defaultVisibility: override.defaultVisibility ?? base.defaultVisibility ?? null,
    columnSpan: override.columnSpan ?? base.columnSpan ?? null,
  } satisfies AcceleratorTenantWidgetOverrideRecord;
}

function buildOverrideMap(
  widgets: readonly AcceleratorTenantWidgetOverrideRecord[],
) {
  return widgets.reduce<Map<string, AcceleratorTenantWidgetOverrideRecord>>((map, entry) => {
    map.set(entry.widgetId, mergeWidgetOverride(map.get(entry.widgetId) ?? null, entry)!);
    return map;
  }, new Map());
}

export function readAcceleratorTenantWidgetCompositionRecord(
  value: unknown,
): AcceleratorTenantWidgetCompositionRecord | null {
  const record = asRecord(value);
  if (!record || !Array.isArray(record.widgets)) {
    return null;
  }

  const widgets = record.widgets
    .map((entry) => readWidgetOverride(entry))
    .filter((entry): entry is AcceleratorTenantWidgetOverrideRecord => Boolean(entry));

  return widgets.length > 0 ? { widgets } : null;
}

export function mergeAcceleratorTenantWidgetCompositionRecords(
  base: AcceleratorTenantWidgetCompositionRecord | null,
  override: AcceleratorTenantWidgetCompositionRecord | null,
) {
  const entries = [
    ...(base?.widgets ?? []),
    ...(override?.widgets ?? []),
  ];

  if (entries.length === 0) {
    return null;
  }

  return {
    widgets: [...buildOverrideMap(entries).values()],
  } satisfies AcceleratorTenantWidgetCompositionRecord;
}

export function resolveAcceleratorWidgetSetComposition(args: {
  widgetSet?: AcceleratorWidgetSetKey | AcceleratorWidgetSet | null;
  widgetSetKey?: AcceleratorWidgetSetKey | null;
  widgetComposition?: AcceleratorTenantWidgetCompositionRecord | null;
}) {
  const requestedWidgetSet = args.widgetSet ?? args.widgetSetKey ?? null;
  const baseWidgetSet = resolveAcceleratorWidgetSetInput(requestedWidgetSet);
  if (!baseWidgetSet) {
    throw new Error(`Accelerator widget set is not configured: ${
      typeof requestedWidgetSet === "string" ? requestedWidgetSet : requestedWidgetSet?.key ?? "unknown"
    }`);
  }

  return composeAcceleratorWidgetSet({
    baseWidgetSet,
    widgetComposition: args.widgetComposition ?? null,
  });
}
