import {
  buildRuntimeCacheKey,
  readThroughRuntimeCache,
} from "@/lib/server/runtime-cache";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import {
  isAcceleratorPortfolioWidgetId,
  isAcceleratorWorkspaceLayoutSlot,
  isImmigrationWorkspaceWidgetId,
} from "@/lib/accelerator/workspace-widget-schema";
import type {
  AcceleratorProductizationDbClient,
  AcceleratorWidgetSet,
  AcceleratorWidgetSetEntry,
} from "./schema";
import { normalizeAcceleratorWidgetSetKey } from "./compatibility-keys";
import {
  ACCELERATOR_WIDGET_SETS,
  getAcceleratorWidgetSet,
} from "./widget-sets";

const WIDGET_SET_REGISTRY_TTL_MS = 15 * 1000;
const WIDGET_SET_REGISTRY_TABLE = "accelerator_widget_set_registry";

type AcceleratorWidgetSetRegistryRow = {
  key?: unknown;
  name?: unknown;
  layout_id?: unknown;
  widgets?: unknown;
};

type AcceleratorWidgetSetRegistryEntryRow = {
  widget_id?: unknown;
  slot?: unknown;
  order?: unknown;
  is_required?: unknown;
  default_visibility?: unknown;
  column_span?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function normalizeVisibility(value: unknown) {
  return value === "visible" || value === "hidden" || value === "operator_only"
    ? value
    : null;
}

function normalizeColumnSpan(value: unknown) {
  return value === 2 || value === 3 || value === 4 || value === 6 ? value : null;
}

function getDefaultWidgetSetList() {
  return Object.values(ACCELERATOR_WIDGET_SETS);
}

function sortWidgetEntries(
  widgets: readonly AcceleratorWidgetSetEntry[],
) {
  return [...widgets].sort((left, right) => (
    left.order - right.order || left.widgetId.localeCompare(right.widgetId)
  ));
}

function normalizeAcceleratorWidgetSetEntry(
  value: unknown,
): AcceleratorWidgetSetEntry | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const row = value as AcceleratorWidgetSetRegistryEntryRow;
  const widgetId = readString(row.widget_id);
  const slot = readString(row.slot);
  const order = readInteger(row.order);
  const defaultVisibility = normalizeVisibility(row.default_visibility);
  const columnSpan = normalizeColumnSpan(row.column_span);

  if (
    !widgetId
    || !(isAcceleratorPortfolioWidgetId(widgetId) || isImmigrationWorkspaceWidgetId(widgetId))
    || !slot
    || !isAcceleratorWorkspaceLayoutSlot(slot)
    || order === null
    || order < 1
    || typeof row.is_required !== "boolean"
    || !defaultVisibility
  ) {
    return null;
  }

  return {
    widgetId: widgetId as AcceleratorWidgetSetEntry["widgetId"],
    slot: slot as AcceleratorWidgetSetEntry["slot"],
    order,
    isRequired: row.is_required,
    defaultVisibility,
    columnSpan: columnSpan ?? undefined,
  } satisfies AcceleratorWidgetSetEntry;
}

function normalizeAcceleratorWidgetSetRegistryRow(
  row: AcceleratorWidgetSetRegistryRow,
): AcceleratorWidgetSet | null {
  const key = readString(row.key);
  const name = readString(row.name);
  const layoutId = readString(row.layout_id);
  const widgets = Array.isArray(row.widgets)
    ? row.widgets
      .map((entry) => normalizeAcceleratorWidgetSetEntry(entry))
      .filter((entry): entry is AcceleratorWidgetSetEntry => entry !== null)
    : null;

  if (!key || !name || !layoutId || !widgets || widgets.length === 0) {
    return null;
  }

  return {
    key,
    name,
    layoutId,
    widgets: sortWidgetEntries(widgets),
  } satisfies AcceleratorWidgetSet;
}

export async function listAcceleratorWidgetSetsFromDb(args: {
  db: AcceleratorProductizationDbClient;
}): Promise<readonly AcceleratorWidgetSet[]> {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["accelerator-widget-set-registry"]),
    WIDGET_SET_REGISTRY_TTL_MS,
    async () => {
      const { data, error } = await args.db
        .from(WIDGET_SET_REGISTRY_TABLE)
        .select([
          "key",
          "name",
          "layout_id",
          "widgets",
        ].join(", "))
        .eq("is_active", true)
        .order("key", { ascending: true });

      if (error) {
        if (isMissingSupabaseRelationError(error, WIDGET_SET_REGISTRY_TABLE)) {
          warnSupabaseMissingRelation({
            error,
            table: WIDGET_SET_REGISTRY_TABLE,
            fallback: "built-in accelerator widget sets",
          });
        } else {
          console.error("[accelerator-productization] widget-set registry load error:", error);
        }

        return getDefaultWidgetSetList();
      }

      if (!Array.isArray(data) || data.length === 0) {
        return getDefaultWidgetSetList();
      }

      const widgetSets = data
        .map((row) => normalizeAcceleratorWidgetSetRegistryRow(row as AcceleratorWidgetSetRegistryRow))
        .filter((row): row is AcceleratorWidgetSet => row !== null);

      return widgetSets.length > 0 ? widgetSets : getDefaultWidgetSetList();
    },
  );
}

export async function loadAcceleratorWidgetSetFromDb(args: {
  db: AcceleratorProductizationDbClient;
  key: string | null | undefined;
}): Promise<AcceleratorWidgetSet | null> {
  const requestedKey = readString(args.key);
  const key = normalizeAcceleratorWidgetSetKey(requestedKey) ?? requestedKey;
  if (!key) {
    return null;
  }

  const widgetSets = await listAcceleratorWidgetSetsFromDb({
    db: args.db,
  });

  return widgetSets.find((widgetSet) => widgetSet.key === key)
    ?? getAcceleratorWidgetSet(key)
    ?? getAcceleratorWidgetSet(requestedKey)
    ?? null;
}
