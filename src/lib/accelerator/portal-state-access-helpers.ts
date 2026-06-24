import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { normalizeAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
  type PortfolioFieldScope,
} from "@/lib/accelerator/portfolio/field-scopes";
import type { PortfolioProvenanceViewer } from "@/lib/accelerator/portfolio/provenance";
import { getTrustPolicyActorPermissions } from "@/lib/accelerator/trust-policy/actors";
import {
  resolvePortfolioCanonicalFieldAccessGate,
  type PortfolioCanonicalFieldAccessGate,
} from "@/lib/accelerator/trust-policy/field-policy";
import type { TrustPolicyActorClass } from "@/lib/accelerator/trust-policy/types";
import { GATED_ACCELERATOR_PORTAL_FIELDS } from "./portal-state-gated-fields";

type JsonRecord = Record<string, unknown>;

export type AcceleratorPortalStateViewer = {
  actorClass?: TrustPolicyActorClass | null;
  scopes?: readonly string[] | null;
  fieldScopes?: readonly PortfolioFieldScope[] | null;
};

export function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

export function hasOwnEntries(value: JsonRecord) {
  return Object.keys(value).length > 0;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecordPath(record: JsonRecord, path: string) {
  const segments = path.split(".").filter(Boolean);
  let cursor: unknown = record;

  for (const segment of segments) {
    const next = asRecord(cursor);
    if (!next || !(segment in next)) {
      return undefined;
    }
    cursor = next[segment];
  }

  return cursor;
}

function writeRecordPath(record: JsonRecord, path: string, value: unknown) {
  const segments = path.split(".").filter(Boolean);
  if (segments.length === 0) {
    return;
  }

  let cursor = record;
  for (const segment of segments.slice(0, -1)) {
    const next = asRecord(cursor[segment]);
    cursor[segment] = next ? { ...next } : {};
    cursor = cursor[segment] as JsonRecord;
  }

  cursor[segments[segments.length - 1] as string] = value;
}

function isMeaningfulValue(value: unknown) {
  if (typeof value === "string") {
    return value.trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>).length > 0;
  }
  return value !== null && value !== undefined;
}

function normalizeDataPack(dataPack: AcceleratorDataPack) {
  return normalizeAcceleratorDataPack(
    dataPack,
    readString(dataPack.startup.name) ?? "Startup",
  );
}

function resolveViewerScopes(viewer?: AcceleratorPortalStateViewer | null) {
  const scopes = new Set<string>();

  for (const scope of viewer?.scopes ?? []) {
    const normalized = readString(scope);
    if (normalized) {
      scopes.add(normalized);
    }
  }

  const actorClass = viewer?.actorClass ?? null;
  if (actorClass) {
    for (const visibility of getTrustPolicyActorPermissions(actorClass).canViewVisibility) {
      scopes.add(visibility);
    }
  }

  return [...scopes];
}

function resolveViewerFieldScopes(viewer?: AcceleratorPortalStateViewer | null) {
  if (viewer?.fieldScopes) {
    return [...viewer.fieldScopes];
  }

  switch (viewer?.actorClass) {
    case "operator_owner":
    case "operator_admin":
    case "platform_admin":
      return [...ADMIN_PORTFOLIO_FIELD_SCOPES];
    case "operator_editor":
    case "operator_viewer":
    case "automation_account":
    case "ai_system":
      return [...OPERATOR_PORTFOLIO_FIELD_SCOPES];
    default:
      return [];
  }
}

export function buildViewerForStoredState(
  viewer?: AcceleratorPortalStateViewer | null,
): PortfolioProvenanceViewer {
  const accessGates = [
    ...resolveViewerScopes(viewer),
    ...resolveViewerFieldScopes(viewer),
  ];
  return {
    scopes: resolveViewerFieldScopes(viewer),
    accessGates,
  };
}

function viewerCanAccessGate(args: {
  viewer?: AcceleratorPortalStateViewer | null;
  accessGate: PortfolioCanonicalFieldAccessGate;
}) {
  return resolveViewerScopes(args.viewer).includes(args.accessGate);
}

export function readPortalStateGatedMap(value: unknown) {
  const record = asRecord(value) ?? {};
  const next: Record<string, unknown> = {};

  for (const field of GATED_ACCELERATOR_PORTAL_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(record, field.canonicalPath)) {
      next[field.canonicalPath] = record[field.canonicalPath];
    }
  }

  return next;
}

export function extractGatedCanonicalValuesFromDataPack(
  dataPack: AcceleratorDataPack,
) {
  const normalized = normalizeDataPack(dataPack);
  const record = normalized as unknown as JsonRecord;
  const gated: Record<string, unknown> = {};

  for (const field of GATED_ACCELERATOR_PORTAL_FIELDS) {
    const accessGate = resolvePortfolioCanonicalFieldAccessGate(field.canonicalPath);
    if (!accessGate) {
      continue;
    }

    const value = readRecordPath(record, field.dataPackPath);
    if (isMeaningfulValue(value)) {
      gated[field.canonicalPath] = value;
    }
  }

  return gated;
}

export function redactGatedValuesFromDataPack(dataPack: AcceleratorDataPack) {
  const publicDataPack = normalizeDataPack(dataPack);
  const record = publicDataPack as unknown as JsonRecord;

  for (const field of GATED_ACCELERATOR_PORTAL_FIELDS) {
    if (resolvePortfolioCanonicalFieldAccessGate(field.canonicalPath)) {
      writeRecordPath(record, field.dataPackPath, field.emptyValue);
    }
  }

  return publicDataPack;
}

export function applyGatedValuesToDataPack(args: {
  dataPack: AcceleratorDataPack;
  gatedValues: Record<string, unknown>;
  viewer?: AcceleratorPortalStateViewer | null;
}) {
  const nextDataPack = normalizeDataPack(args.dataPack);
  const record = nextDataPack as unknown as JsonRecord;

  for (const field of GATED_ACCELERATOR_PORTAL_FIELDS) {
    const accessGate = resolvePortfolioCanonicalFieldAccessGate(field.canonicalPath);
    if (!accessGate || !viewerCanAccessGate({ viewer: args.viewer, accessGate })) {
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(args.gatedValues, field.canonicalPath)) {
      writeRecordPath(record, field.dataPackPath, args.gatedValues[field.canonicalPath]);
    }
  }

  return nextDataPack;
}
