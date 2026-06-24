import type {
  AcceleratorWorkspaceWidgetId,
} from "@/lib/accelerator/workspace-widget-schema";
import type {
  AcceleratorTenantWidgetCompositionRecord,
  AcceleratorWidgetSet,
  AcceleratorWidgetSetEntry,
  KnownAcceleratorWidgetSetKey,
} from "./schema";
import { composeAcceleratorWidgetSet } from "./widget-set-resolution";

const SHARED_FOUNDER_NETWORKING_WIDGETS: AcceleratorWidgetSet["widgets"] = [
  { widgetId: "founder_identity", slot: "hero", order: 1, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "metric_strip", slot: "metrics", order: 2, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "founder_snapshot", slot: "main_left", order: 3, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "venture_summary", slot: "main_right", order: 4, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "program_goals", slot: "main_right", order: 5, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "open_to", slot: "network", order: 6, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "latest_activity", slot: "main_left", order: 7, isRequired: false, defaultVisibility: "visible" },
  { widgetId: "contact", slot: "footer", order: 8, isRequired: false, defaultVisibility: "visible" },
  { widgetId: "venture_website", slot: "main_left", order: 9, isRequired: false, defaultVisibility: "hidden" },
  { widgetId: "documents", slot: "main_right", order: 10, isRequired: false, defaultVisibility: "hidden" },
  { widgetId: "intro_video", slot: "main_right", order: 11, isRequired: false, defaultVisibility: "hidden" },
  { widgetId: "readiness_scorecard", slot: "main_left", order: 12, isRequired: false, defaultVisibility: "hidden" },
  { widgetId: "media_kit", slot: "main_right", order: 13, isRequired: false, defaultVisibility: "hidden" },
  { widgetId: "tasks_list", slot: "main_left", order: 14, isRequired: false, defaultVisibility: "hidden" },
  { widgetId: "announcements_feed", slot: "main_left", order: 15, isRequired: false, defaultVisibility: "hidden" },
] as const;

const IMMIGRATION_WORKSPACE_V2_WIDGETS: AcceleratorWidgetSet["widgets"] = [
  { widgetId: "consultant_note", slot: "canvas", order: 1, isRequired: true, defaultVisibility: "visible", columnSpan: 6 },
  { widgetId: "case_summary", slot: "canvas", order: 2, isRequired: true, defaultVisibility: "visible", columnSpan: 4 },
  { widgetId: "action_items", slot: "canvas", order: 3, isRequired: true, defaultVisibility: "visible", columnSpan: 2 },
  { widgetId: "stage_overview", slot: "canvas", order: 4, isRequired: true, defaultVisibility: "visible", columnSpan: 3 },
  { widgetId: "document_list", slot: "canvas", order: 5, isRequired: true, defaultVisibility: "visible", columnSpan: 3 },
  { widgetId: "glance_metrics", slot: "canvas", order: 6, isRequired: true, defaultVisibility: "visible", columnSpan: 2 },
  { widgetId: "appointment_scheduler", slot: "canvas", order: 7, isRequired: false, defaultVisibility: "visible", columnSpan: 2 },
  { widgetId: "family_checklist", slot: "canvas", order: 8, isRequired: true, defaultVisibility: "visible", columnSpan: 2 },
  { widgetId: "activity_feed", slot: "canvas", order: 9, isRequired: false, defaultVisibility: "hidden", columnSpan: 3 },
  { widgetId: "journey_timeline", slot: "canvas", order: 10, isRequired: false, defaultVisibility: "hidden", columnSpan: 6 },
] as const;

type AcceleratorWidgetSetDefinition = {
  key: KnownAcceleratorWidgetSetKey;
  name: string;
  layoutId?: string;
  extends?: KnownAcceleratorWidgetSetKey;
  widgets?: readonly AcceleratorWidgetSetEntry[];
  widgetComposition?: AcceleratorTenantWidgetCompositionRecord | null;
};

const WIDGET_SET_KEY_ALIASES = {
  bfn_founder_portfolio_v2: "accelerator_portfolio_editorial_v1",
  accelerator_founder_portfolio_editorial_v1: "accelerator_portfolio_editorial_v1",
  accelerator_founder_portfolio_v1: "accelerator_portfolio_v1",
  immigration_workspace_founder_portfolio_v1: "immigration_workspace_portfolio_v1",
} as const satisfies Record<string, KnownAcceleratorWidgetSetKey>;

export const ACCELERATOR_WIDGET_SET_DEFINITIONS: Record<KnownAcceleratorWidgetSetKey, AcceleratorWidgetSetDefinition> = {
  accelerator_portfolio_v1: {
    key: "accelerator_portfolio_v1",
    name: "Accelerator Portfolio V1",
    layoutId: "accelerator_portfolio_v1",
    widgets: SHARED_FOUNDER_NETWORKING_WIDGETS,
  },
  accelerator_portfolio_editorial_v1: {
    key: "accelerator_portfolio_editorial_v1",
    name: "Accelerator Portfolio Editorial V1",
    extends: "accelerator_portfolio_v1",
    layoutId: "accelerator_portfolio_editorial_v1",
  },
  immigration_workspace_portfolio_v1: {
    key: "immigration_workspace_portfolio_v1",
    name: "Immigration Workspace Portfolio V1",
    extends: "accelerator_portfolio_v1",
    layoutId: "immigration_workspace_portfolio_v1",
  },
  immigration_workspace_matter_v2: {
    key: "immigration_workspace_matter_v2",
    name: "Immigration Workspace Matter V2",
    layoutId: "immigration_workspace_matter_v2",
    widgets: IMMIGRATION_WORKSPACE_V2_WIDGETS,
  },
};

function resolveAcceleratorWidgetSetDefinition(
  key: KnownAcceleratorWidgetSetKey,
  lineage: readonly KnownAcceleratorWidgetSetKey[] = [],
): AcceleratorWidgetSet {
  if (lineage.includes(key)) {
    throw new Error(`Accelerator widget set inheritance cycle detected: ${[...lineage, key].join(" -> ")}`);
  }

  const definition = ACCELERATOR_WIDGET_SET_DEFINITIONS[key];
  if (!definition.extends) {
    if (!definition.layoutId || !definition.widgets) {
      throw new Error(`Accelerator widget set definition is incomplete: ${key}`);
    }

    return {
      key: definition.key,
      name: definition.name,
      layoutId: definition.layoutId,
      widgets: definition.widgets,
    } satisfies AcceleratorWidgetSet;
  }

  const baseWidgetSet = resolveAcceleratorWidgetSetDefinition(definition.extends, [...lineage, key]);

  return composeAcceleratorWidgetSet({
    baseWidgetSet,
    key: definition.key,
    name: definition.name,
    layoutId: definition.layoutId ?? baseWidgetSet.layoutId,
    widgetComposition: definition.widgetComposition ?? null,
  });
}

export const ACCELERATOR_WIDGET_SETS = Object.fromEntries(
  (Object.keys(ACCELERATOR_WIDGET_SET_DEFINITIONS) as KnownAcceleratorWidgetSetKey[]).map((key) => [
    key,
    resolveAcceleratorWidgetSetDefinition(key),
  ]),
) as Record<KnownAcceleratorWidgetSetKey, AcceleratorWidgetSet>;

export const KNOWN_ACCELERATOR_WIDGET_SET_KEYS = [
  "accelerator_portfolio_editorial_v1",
  "immigration_workspace_portfolio_v1",
  "immigration_workspace_matter_v2",
  "accelerator_portfolio_v1",
] as const satisfies readonly KnownAcceleratorWidgetSetKey[];

function normalizeAcceleratorWidgetSetDefinitionKey(
  key: string | null | undefined,
): KnownAcceleratorWidgetSetKey | null {
  if (!key) return null;
  const normalizedKey = WIDGET_SET_KEY_ALIASES[key as keyof typeof WIDGET_SET_KEY_ALIASES] ?? key;
  return normalizedKey in ACCELERATOR_WIDGET_SET_DEFINITIONS
    ? normalizedKey as KnownAcceleratorWidgetSetKey
    : null;
}

export function getAcceleratorWidgetSet(key: string | null | undefined) {
  const normalizedKey = normalizeAcceleratorWidgetSetDefinitionKey(key);
  if (!normalizedKey) return null;
  return ACCELERATOR_WIDGET_SETS[normalizedKey] ?? null;
}

export function resolveAcceleratorWidgetSetInput(
  value: string | AcceleratorWidgetSet | null | undefined,
) {
  return typeof value === "string" || value == null
    ? getAcceleratorWidgetSet(value)
    : value;
}

export function listAcceleratorWidgetIdsForSet(key: string | null | undefined): readonly AcceleratorWorkspaceWidgetId[] {
  return getAcceleratorWidgetSet(key)?.widgets.map((widget) => widget.widgetId) ?? [];
}
