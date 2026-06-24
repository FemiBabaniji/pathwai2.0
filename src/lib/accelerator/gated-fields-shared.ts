import {
  hashPortfolioGatedValue,
  normalizePortfolioStoredState,
  type PortfolioFieldProvenance,
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import {
  type PortfolioFieldScope,
  readPortfolioFieldScopeArray,
} from "@/lib/accelerator/portfolio/field-scopes";
import { readPortfolioSourceTrustTier } from "@/lib/accelerator/portfolio/source-policy";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import {
  readFounderPublishedRuntimeRecord,
  type FounderPublishedRuntimeRow,
} from "@/lib/founder/published-runtime-repository";

type JsonRecord = Record<string, unknown>;

type GatedFieldValueSnapshot = {
  value: string | null;
  reason: string | null;
  gatedAt: string | null;
  lastValueHash: string | null;
  requiredScopes: PortfolioFieldScope[];
};

export type EngagementSnapshotRow = FounderPublishedRuntimeRow & {
  id: string;
  name?: string | null;
  slug?: string | null;
};

export type AcceleratorGatedFieldRow = {
  provenanceId: string;
  portalId: string;
  portalName: string | null;
  portalSlug: string | null;
  canonicalPath: string;
  requiredScopes: PortfolioFieldScope[];
  reason: string | null;
  gatedAt: string | null;
  lastValueHash: string | null;
};

export type AcceleratorFounderGatedFieldRow = AcceleratorGatedFieldRow & {
  value: string | null;
};

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStoredGatedRequiredScopes(metadata: unknown) {
  return readPortfolioFieldScopeArray(asRecord(metadata).requiredScopes);
}

function readStoredGatedReason(metadata: unknown) {
  const record = asRecord(metadata);
  return readString(record.gatedReason) ?? readString(record.reason);
}

function readStoredGatedAt(metadata: unknown) {
  return readString(asRecord(metadata).gatedAt);
}

function readStoredGatedTrustTier(metadata: unknown) {
  return readPortfolioSourceTrustTier(asRecord(metadata).sourceTrustTier, null);
}

function buildDefaultGatedReason(requiredScopes: readonly PortfolioFieldScope[]) {
  const primaryScope = requiredScopes[0] ?? null;
  switch (primaryScope) {
    case "admin:legal_disclosure":
      return "Operator marked this as legal-disclosure.";
    case "admin:financial_disclosure":
      return "Operator marked this as financial-disclosure.";
    case "admin:medical_disclosure":
      return "Operator marked this as medical-disclosure.";
    case "operator:risk_signals":
      return "Operator marked this as risk-signals.";
    case "operator:internal_notes":
      return "Operator marked this as internal-notes.";
    default:
      return "Operator marked this as restricted.";
  }
}

export function sortByNewestTimestamp<T extends { gatedAt: string | null }>(
  items: readonly T[],
) {
  return [...items].sort((left, right) => {
    const leftMs = left.gatedAt ? Date.parse(left.gatedAt) : Number.NEGATIVE_INFINITY;
    const rightMs = right.gatedAt ? Date.parse(right.gatedAt) : Number.NEGATIVE_INFINITY;
    return rightMs - leftMs;
  });
}

export function buildLatestGatedValueIndex(storedState: PortfolioStoredState) {
  const submissionById = new Map(
    storedState.contextSubmissions.map((submission) => [submission.id, submission] as const),
  );
  const proposals = [...storedState.proposals]
    .filter((proposal) => readStoredGatedTrustTier(proposal.metadata) === "stored_gated")
    .sort((left, right) => (
      Date.parse(right.createdAt) - Date.parse(left.createdAt)
      || right.id.localeCompare(left.id)
    ));
  const index = new Map<string, GatedFieldValueSnapshot>();

  for (const proposal of proposals) {
    const submission = typeof proposal.sourceSubmissionId === "string"
      ? submissionById.get(proposal.sourceSubmissionId) ?? null
      : null;
    const requiredScopes = readStoredGatedRequiredScopes(proposal.metadata);
    const gatedAt = readStoredGatedAt(proposal.metadata)
      ?? submission?.createdAt
      ?? proposal.createdAt;
    const reason = readStoredGatedReason(proposal.metadata)
      ?? readStoredGatedReason(submission?.metadata)
      ?? buildDefaultGatedReason(requiredScopes);

    for (const change of proposal.changes) {
      if (!change.canonicalPath || index.has(change.canonicalPath)) {
        continue;
      }

      index.set(change.canonicalPath, {
        value: change.proposedValue ?? null,
        reason,
        gatedAt,
        lastValueHash: hashPortfolioGatedValue(change.proposedValue ?? null),
        requiredScopes,
      });
    }
  }

  return index;
}

export function buildAcceleratorGatedFieldProvenanceId(args: {
  portalId: string;
  canonicalPath: string;
}) {
  return `${args.portalId}:${args.canonicalPath}`;
}

export function buildGatedRowFromProvenance(args: {
  portalId: string;
  portalName?: string | null;
  portalSlug?: string | null;
  canonicalPath: string;
  provenance: PortfolioFieldProvenance;
  valueSnapshot?: GatedFieldValueSnapshot | null;
}) : AcceleratorGatedFieldRow {
  const requiredScopes = args.provenance.requiredScopes.length > 0
    ? args.provenance.requiredScopes
    : args.valueSnapshot?.requiredScopes ?? [];
  const reason = args.provenance.gatedReason
    ?? args.valueSnapshot?.reason
    ?? buildDefaultGatedReason(requiredScopes);
  const gatedAt = args.provenance.gatedAt
    ?? args.provenance.updatedAt
    ?? args.valueSnapshot?.gatedAt
    ?? null;
  const lastValueHash = args.provenance.lastValueHash
    ?? args.valueSnapshot?.lastValueHash
    ?? null;

  return {
    provenanceId: buildAcceleratorGatedFieldProvenanceId({
      portalId: args.portalId,
      canonicalPath: args.canonicalPath,
    }),
    portalId: args.portalId,
    portalName: readString(args.portalName),
    portalSlug: readString(args.portalSlug),
    canonicalPath: args.canonicalPath,
    requiredScopes,
    reason,
    gatedAt,
    lastValueHash,
  };
}

export function resolveStoredStateFromRow(row: EngagementSnapshotRow) {
  const founderRuntime = readFounderPublishedRuntimeRecord(row, {
    actorClass: "operator_owner",
  });
  const mergedPortalState = loadPortalStateForViewer({
    portalState: row.portal_state,
    portalStateGated: row.portal_state_gated,
    viewer: {
      actorClass: "operator_owner",
    },
  });
  const snapshot = parseAcceleratorPublishedSnapshot(
    founderRuntime?.snapshot ?? mergedPortalState,
  );
  if (snapshot?.portfolioState) {
    return snapshot.portfolioState;
  }

  return normalizePortfolioStoredState(asRecord(mergedPortalState).portfolioState) ?? null;
}

export function parseAcceleratorGatedFieldProvenanceId(provenanceId: string) {
  const trimmed = provenanceId.trim();
  const separatorIndex = trimmed.indexOf(":");
  if (separatorIndex <= 0 || separatorIndex >= trimmed.length - 1) {
    return null;
  }

  const portalId = trimmed.slice(0, separatorIndex).trim();
  const canonicalPath = trimmed.slice(separatorIndex + 1).trim();
  return portalId && canonicalPath ? { portalId, canonicalPath } : null;
}
