import type { AcceleratorRecordEvidenceSourceKind } from "@/lib/accelerator/records/types";
import type {
  PortfolioContextVisibilityScope,
  PortfolioMutationSource,
} from "./schema";
import {
  mergePortfolioFieldScopes,
  type PortfolioFieldScope,
} from "./field-scopes";

export type PortfolioSourceTrustTier =
  | "self_asserted_unverified"
  | "operator_confirmed"
  | "ai_inferred_unconfirmed"
  | "stored_gated";

export type PortfolioSourcePersistenceMode =
  | "apply_directly"
  | "proposal_required"
  | "store_gated";

export const STORED_GATED_PROVENANCE_ENV_FLAG = "ACCELERATOR_ENABLE_STORED_GATED_PROVENANCE";
export const PORTFOLIO_PRIVATE_CONTEXT_SCOPE = "operator:internal_notes" as const satisfies PortfolioFieldScope;
export const PORTFOLIO_PRIVATE_CONTEXT_ADMIN_SCOPE = PORTFOLIO_PRIVATE_CONTEXT_SCOPE;
export const DEFAULT_STORED_GATED_REQUIRED_SCOPES = [PORTFOLIO_PRIVATE_CONTEXT_SCOPE] as const;

type ResolvePortfolioMutationPersistenceArgs = {
  source: PortfolioMutationSource;
  visibilityScope?: PortfolioContextVisibilityScope | null;
  enableStoredGated?: boolean;
  requiredScopes?: readonly PortfolioFieldScope[] | null;
};

function normalizePortfolioMutationPersistenceArgs(
  args: PortfolioMutationSource | ResolvePortfolioMutationPersistenceArgs,
): ResolvePortfolioMutationPersistenceArgs {
  return typeof args === "string"
    ? { source: args }
    : args;
}

export type PortfolioMutationSourceDefinition = {
  source: PortfolioMutationSource;
  label: string;
  trustTier: PortfolioSourceTrustTier;
  recordEvidenceSource: AcceleratorRecordEvidenceSourceKind | null;
};

const PORTFOLIO_MUTATION_SOURCE_DEFINITIONS: Record<PortfolioMutationSource, PortfolioMutationSourceDefinition> = {
  founder_intake: {
    source: "founder_intake",
    label: "Founder intake",
    trustTier: "self_asserted_unverified",
    recordEvidenceSource: null,
  },
  accelerator_intake: {
    source: "accelerator_intake",
    label: "Accelerator intake",
    trustTier: "operator_confirmed",
    recordEvidenceSource: null,
  },
  airtable_ingestion: {
    source: "airtable_ingestion",
    label: "Airtable sync",
    trustTier: "operator_confirmed",
    recordEvidenceSource: null,
  },
  founder_portal_update: {
    source: "founder_portal_update",
    label: "Founder edit",
    trustTier: "self_asserted_unverified",
    recordEvidenceSource: "portal_profile_update",
  },
  ai_enrichment: {
    source: "ai_enrichment",
    label: "AI enrichment",
    trustTier: "ai_inferred_unconfirmed",
    recordEvidenceSource: null,
  },
  operator_update: {
    source: "operator_update",
    label: "Operator edit",
    trustTier: "operator_confirmed",
    recordEvidenceSource: "proposal_review",
  },
  controller_context: {
    source: "controller_context",
    label: "Controller context",
    trustTier: "operator_confirmed",
    recordEvidenceSource: null,
  },
  client_interaction: {
    source: "client_interaction",
    label: "Client interaction",
    trustTier: "self_asserted_unverified",
    recordEvidenceSource: null,
  },
};

export function getPortfolioMutationSourceDefinition(source: PortfolioMutationSource) {
  return PORTFOLIO_MUTATION_SOURCE_DEFINITIONS[source];
}

export function formatPortfolioSourceLabel(source: PortfolioMutationSource) {
  return getPortfolioMutationSourceDefinition(source).label;
}

export function isPortfolioMutationSource(value: unknown): value is PortfolioMutationSource {
  return typeof value === "string" && value in PORTFOLIO_MUTATION_SOURCE_DEFINITIONS;
}

export function isPortfolioSourceTrustTier(value: unknown): value is PortfolioSourceTrustTier {
  return value === "self_asserted_unverified"
    || value === "operator_confirmed"
    || value === "ai_inferred_unconfirmed"
    || value === "stored_gated";
}

export function readPortfolioSourceTrustTier(
  value: unknown,
  fallback: PortfolioSourceTrustTier | null = null,
) {
  return isPortfolioSourceTrustTier(value) ? value : fallback;
}

export function resolvePortfolioSourceTrustTier(source: PortfolioMutationSource) {
  return getPortfolioMutationSourceDefinition(source).trustTier;
}

export function isStoredGatedProvenanceEnabled() {
  return process.env[STORED_GATED_PROVENANCE_ENV_FLAG] === "1";
}

export function resolveStoredGatedRequiredScopes(requiredScopes?: readonly PortfolioFieldScope[] | null) {
  const normalized = mergePortfolioFieldScopes(requiredScopes ?? []);
  return normalized.length > 0
    ? normalized
    : [...DEFAULT_STORED_GATED_REQUIRED_SCOPES];
}

export function resolvePortfolioMutationPersistenceMode(
  args: PortfolioMutationSource | ResolvePortfolioMutationPersistenceArgs,
) {
  const normalized = normalizePortfolioMutationPersistenceArgs(args);
  if (
    normalized.source === "ai_enrichment"
    && normalized.enableStoredGated
    && normalized.visibilityScope === "private_to_pathwai"
  ) {
    return "store_gated";
  }

  return resolvePortfolioSourceTrustTier(normalized.source) === "ai_inferred_unconfirmed"
    ? "proposal_required"
    : "apply_directly";
}

export function resolvePortfolioMutationTrustTier(
  args: PortfolioMutationSource | ResolvePortfolioMutationPersistenceArgs,
) {
  const normalized = normalizePortfolioMutationPersistenceArgs(args);
  return resolvePortfolioMutationPersistenceMode(normalized) === "store_gated"
    ? "stored_gated"
    : resolvePortfolioSourceTrustTier(normalized.source);
}

export function resolvePortfolioRecordEvidenceSource(source: PortfolioMutationSource) {
  return getPortfolioMutationSourceDefinition(source).recordEvidenceSource;
}

export function resolvePortfolioAppliedMutationSource(args: {
  approverType?: "founder" | "operator" | null;
}) : Extract<PortfolioMutationSource, "founder_portal_update" | "operator_update"> {
  return args.approverType === "operator"
    ? "operator_update"
    : "founder_portal_update";
}

export function buildPortfolioSourceMetadata(
  args: PortfolioMutationSource | ResolvePortfolioMutationPersistenceArgs,
) {
  const normalized = normalizePortfolioMutationPersistenceArgs(args);
  const persistenceMode = resolvePortfolioMutationPersistenceMode(normalized);
  const requiredScopes = resolveStoredGatedRequiredScopes(normalized.requiredScopes);
  return {
    source: normalized.source,
    sourceLabel: formatPortfolioSourceLabel(normalized.source),
    sourceTrustTier: resolvePortfolioMutationTrustTier(normalized),
    sourcePersistenceMode: persistenceMode,
    ...(persistenceMode === "store_gated"
      ? {
          requiredScopes,
          accessGate: requiredScopes[0] ?? null,
        }
      : {}),
  };
}
