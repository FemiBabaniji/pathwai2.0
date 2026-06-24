import { summarizeFounderWidgetLabel, type FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type { AcceleratorConflictMarker } from "@/lib/accelerator/packet/types";
import { PORTFOLIO_WIDGET_DEFINITIONS } from "./widget-definitions";
import type { PortfolioMutationSource } from "./schema";
import {
  formatPortfolioSourceLabel,
  getPortfolioFieldProvenance,
  type PortfolioStoredState,
} from "./provenance";
import { FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS } from "./reducer";

type DraftKey = keyof FounderProfileDraft;

const FOUNDER_AUTHORED_SOURCES = new Set<PortfolioMutationSource>([
  "founder_intake",
  "accelerator_intake",
  "airtable_ingestion",
  "founder_portal_update",
]);

function readMeaningfulDraftValue(value: string | null | undefined) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function compareIsoDescending(left: string | null, right: string | null) {
  if (left && right) return right.localeCompare(left);
  if (right) return 1;
  if (left) return -1;
  return 0;
}

function buildFieldLabel(canonicalPath: string) {
  const segment = canonicalPath.split(".").filter(Boolean).pop() ?? canonicalPath;
  const spaced = segment
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .trim();

  if (!spaced) return canonicalPath;
  return `${spaced.slice(0, 1).toUpperCase()}${spaced.slice(1)}`;
}

function resolveWidgetLabelForCanonicalPath(canonicalPath: string) {
  const widget = Object.values(PORTFOLIO_WIDGET_DEFINITIONS).find((definition) => (
    definition.canonicalPaths.includes(canonicalPath)
    && definition.editWidgetId
  ));

  return widget?.editWidgetId
    ? summarizeFounderWidgetLabel(widget.editWidgetId)
    : null;
}

export function isFounderAuthoredPortfolioSource(source: PortfolioMutationSource) {
  return FOUNDER_AUTHORED_SOURCES.has(source);
}

export function resolveOperatorOverrideCanonicalPaths(args: {
  currentDraft: FounderProfileDraft;
  changedDraftKeys: readonly DraftKey[];
  storedState?: PortfolioStoredState | null;
}) {
  const paths = new Set<string>();

  for (const key of args.changedDraftKeys) {
    const currentValue = args.currentDraft[key];
    if (typeof currentValue !== "string" || !readMeaningfulDraftValue(currentValue)) {
      continue;
    }

    for (const canonicalPath of FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS[key] ?? []) {
      const provenance = getPortfolioFieldProvenance({
        storedState: args.storedState,
        path: canonicalPath,
      });

      if (isFounderAuthoredPortfolioSource(provenance.source)) {
        paths.add(canonicalPath);
      }
    }
  }

  return [...paths];
}

export function buildPortfolioConflictMarkers(args: {
  storedState?: PortfolioStoredState | null;
  limit?: number;
}) : AcceleratorConflictMarker[] {
  const storedState = args.storedState ?? null;
  if (!storedState) return [];

  return Object.entries(storedState.provenance)
    .filter(([, provenance]) => provenance.conflictFlag === "operator_override")
    .sort(([, left], [, right]) => compareIsoDescending(
      left.conflictUpdatedAt ?? left.updatedAt ?? null,
      right.conflictUpdatedAt ?? right.updatedAt ?? null,
    ))
    .slice(0, args.limit ?? 8)
    .map(([canonicalPath, provenance]) => ({
      kind: "operator_override",
      canonicalPath,
      fieldLabel: buildFieldLabel(canonicalPath),
      widgetLabel: resolveWidgetLabelForCanonicalPath(canonicalPath),
      currentSourceLabel: formatPortfolioSourceLabel(provenance.source),
      updatedAt: provenance.conflictUpdatedAt ?? provenance.updatedAt ?? null,
    }));
}
