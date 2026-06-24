import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import type {
  TenantPortfolioIndexFieldKey,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import {
  readTrackedFieldsFromCanonicalPath,
} from "./build-founder-history-payload";
import {
  FOUNDER_HISTORY_TRACKED_FIELDS,
  readFounderHistoryDateValue,
  type FounderHistoryFieldRecency,
  type FounderHistoryTimelineEntry,
  type FounderHistoryTrackedField,
} from "./schema";

export function buildFieldRecencyFromIndexRecord(record: TenantPortfolioIndexRecord) {
  const fieldRecency: Partial<Record<FounderHistoryTrackedField, FounderHistoryFieldRecency>> = {};
  const availableFieldSources = record.fieldSources ?? {};
  const trackedFieldKeys = FOUNDER_HISTORY_TRACKED_FIELDS.filter((fieldKey) => fieldKey in availableFieldSources);
  for (const fieldKey of trackedFieldKeys) {
    const source = record.fieldSources?.[fieldKey as unknown as TenantPortfolioIndexFieldKey];
    if (!source) continue;

    fieldRecency[fieldKey] = {
      fieldKey,
      updatedAt: source.updatedAt ?? null,
      source: source.source ?? "published_snapshot",
      eventType: null,
      changeCount: 0,
      latestEntryId: null,
    };
  }

  return fieldRecency;
}

function readFieldSourceFromEvent(entry: FounderHistoryTimelineEntry) {
  switch (entry.source) {
    case "ai_proposal":
      return "ai_proposal";
    case "operator_review":
      return "operator_review";
    case "legacy_state":
      return "legacy_state";
    default:
      return entry.eventType === "founder_ai_enrichment_confirmed"
        || entry.eventType === "founder_ai_enrichment_edited"
        || entry.eventType === "founder_ai_enrichment_reverted"
        ? "ai_enrichment"
        : "founder_portal_update";
  }
}

export function registerFieldUpdate(args: {
  fieldRecency: Partial<Record<FounderHistoryTrackedField, FounderHistoryFieldRecency>>;
  entry: FounderHistoryTimelineEntry;
}) {
  for (const fieldKey of args.entry.fieldKeys) {
    const current = args.fieldRecency[fieldKey];
    const updatedAt = args.entry.at;
    const source = readFieldSourceFromEvent(args.entry);

    if (
      !current
      || readFounderHistoryDateValue(updatedAt) >= readFounderHistoryDateValue(current.updatedAt)
    ) {
      args.fieldRecency[fieldKey] = {
        fieldKey,
        updatedAt,
        source,
        eventType: args.entry.eventType,
        changeCount: (current?.changeCount ?? 0) + 1,
        latestEntryId: args.entry.id,
      };
      continue;
    }

    args.fieldRecency[fieldKey] = {
      ...current,
      changeCount: current.changeCount + 1,
    };
  }
}

export function applyProvenanceGapFill(args: {
  fieldRecency: Partial<Record<FounderHistoryTrackedField, FounderHistoryFieldRecency>>;
  storedState: PortfolioStoredState | null;
}) {
  if (!args.storedState) return;

  for (const [path, provenance] of Object.entries(args.storedState.provenance)) {
    const fieldKeys = readTrackedFieldsFromCanonicalPath(path);
    if (fieldKeys.length === 0) continue;

    for (const fieldKey of fieldKeys) {
      const current = args.fieldRecency[fieldKey];
      if (
        !current
        || readFounderHistoryDateValue(provenance.updatedAt) >= readFounderHistoryDateValue(current.updatedAt)
      ) {
        args.fieldRecency[fieldKey] = {
          fieldKey,
          updatedAt: provenance.updatedAt ?? null,
          source: provenance.source,
          eventType: null,
          changeCount: current?.changeCount ?? 0,
          latestEntryId: provenance.eventId ?? null,
        };
      }
    }
  }
}
