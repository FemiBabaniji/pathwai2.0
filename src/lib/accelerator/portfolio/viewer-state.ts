import { normalizeAcceleratorDataPack } from "@/lib/accelerator/packet/normalize-data-pack";
import type {
  AcceleratorDataPack,
  AcceleratorPresentation,
} from "@/lib/accelerator/packet/types";
import {
  type AcceleratorPublishedSnapshot,
  buildLoadedAcceleratorTemplateFromPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
  PORTFOLIO_FIELD_SCOPES,
  mergePortfolioFieldScopes,
  type PortfolioFieldScope,
} from "@/lib/accelerator/portfolio/field-scopes";
import {
  filterPortfolioStoredStateForViewer,
  type PortfolioFieldProvenance,
  type PortfolioProvenanceViewer,
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import { buildAcceleratorPresentation } from "@/lib/accelerator/projection/build-presentation";
import type {
  AcceleratorRecordAggregateRecord,
  AcceleratorRecordAggregateSnapshot,
  AcceleratorRecordCanonicalFieldSource,
  AcceleratorRecordEvidence,
  AcceleratorRecordFieldMutation,
  AcceleratorRecordJsonRecord,
  AcceleratorRecordProposal,
} from "@/lib/accelerator/records/types";
import {
  resolvePortfolioCanonicalFieldAccessGate,
  resolvePortfolioCanonicalFieldPolicyRule,
  resolveTenantIndexFieldPolicyRule,
} from "@/lib/accelerator/trust-policy/field-policy";
import {
  getTrustPolicyActorPermissions,
  resolveTrustPolicyActorClassForTenantRole,
} from "@/lib/accelerator/trust-policy/actors";
import type {
  TenantDiscoverySafety,
  TrustPolicyActorClass,
  TrustPolicyFieldRule,
} from "@/lib/accelerator/trust-policy/types";
import {
  type TenantPortfolioIndex,
  type TenantPortfolioIndexFieldKey,
  type TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import type { TenantRole } from "@/lib/tenant/auth";

type JsonRecord = Record<string, unknown>;

type PacketFieldProjection = {
  canonicalPath: string;
  dataPackPath: string;
  emptyValue: unknown;
};

export type PortfolioViewerRedaction = {
  path: string;
  reason: string;
  requiredScopes: readonly PortfolioFieldScope[];
};

export type ResolvedAcceleratorPortfolioViewer = {
  actorClass: TrustPolicyActorClass | null;
  fieldScopes: readonly PortfolioFieldScope[];
  accessGates: readonly string[];
  provenanceViewer: PortfolioProvenanceViewer;
};

const PACKET_FIELD_PROJECTIONS: readonly PacketFieldProjection[] = [
  { canonicalPath: "contact.email", dataPackPath: "founder.email", emptyValue: null },
  { canonicalPath: "contact.phone", dataPackPath: "founder.phone", emptyValue: null },
  { canonicalPath: "contact.scheduleUrl", dataPackPath: "startup.demoUrl", emptyValue: null },
  { canonicalPath: "venture.revenueStatus", dataPackPath: "traction.revenueStatus", emptyValue: null },
  { canonicalPath: "venture.vision", dataPackPath: "startup.vision", emptyValue: null },
  { canonicalPath: "venture.incorporated", dataPackPath: "startup.incorporated", emptyValue: null },
  { canonicalPath: "fundraising.externalFunding", dataPackPath: "startup.externalFunding", emptyValue: null },
  { canonicalPath: "program.challenges", dataPackPath: "program.challenges", emptyValue: null },
  { canonicalPath: "program.successDefinition", dataPackPath: "program.successDefinition", emptyValue: null },
  { canonicalPath: "program.expectations", dataPackPath: "program.expectations", emptyValue: null },
  { canonicalPath: "networkIntent.supportQuestions", dataPackPath: "networking.supportQuestions", emptyValue: [] },
  { canonicalPath: "networkIntent.expertiseOffered", dataPackPath: "networking.expertiseOffered", emptyValue: [] },
  { canonicalPath: "networkIntent.peerTopics", dataPackPath: "networking.peerTopics", emptyValue: [] },
  { canonicalPath: "networkIntent.currentTools", dataPackPath: "networking.currentTools", emptyValue: [] },
  { canonicalPath: "networkIntent.resourceGaps", dataPackPath: "networking.resourceGaps", emptyValue: null },
  { canonicalPath: "networkIntent.biggestHurdle", dataPackPath: "networking.biggestHurdle", emptyValue: null },
  { canonicalPath: "networkIntent.learningPreference", dataPackPath: "networking.learningPreference", emptyValue: null },
  { canonicalPath: "networkIntent.giveHelpStyle", dataPackPath: "networking.giveHelpStyle", emptyValue: null },
  { canonicalPath: "networkIntent.workingStyle", dataPackPath: "networking.workingStyle", emptyValue: null },
  { canonicalPath: "networkIntent.feedbackApproach", dataPackPath: "networking.feedbackApproach", emptyValue: null },
  { canonicalPath: "networkIntent.qualitiesContext", dataPackPath: "networking.qualitiesContext", emptyValue: null },
  {
    canonicalPath: "networkIntent.personalDevelopmentGoals",
    dataPackPath: "networking.personalDevelopmentGoals",
    emptyValue: [],
  },
  { canonicalPath: "snapshot.growthAreas", dataPackPath: "networking.growthAreas", emptyValue: [] },
] as const;

const TENANT_INDEX_FIELD_DEFAULTS: Readonly<Record<TenantPortfolioIndexFieldKey, unknown>> = {
  founderName: null,
  founderEmail: null,
  founderRole: null,
  founderLocation: null,
  founderBio: null,
  startupName: "",
  headline: null,
  stage: null,
  revenueStatus: null,
  industries: [],
  cohort: null,
  openTo: [],
  supportAreas: [],
  supportQuestions: [],
  mentorExpertise: [],
  expertiseOffered: [],
  peerTopics: [],
  strengths: [],
  growthAreas: [],
  goals: [],
  qualitiesSought: [],
  currentTools: [],
};

function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function isMeaningfulValue(value: unknown): boolean {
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

function cloneJsonValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((entry) => cloneJsonValue(entry)) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [key, cloneJsonValue(entry)]),
    ) as T;
  }
  return value;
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

  cursor[segments[segments.length - 1] as string] = cloneJsonValue(value);
}

function cloneAggregateRecord(
  aggregate: AcceleratorRecordAggregateRecord | null | undefined,
) {
  if (!aggregate) {
    return null;
  }

  return {
    ...aggregate,
    currentJson: cloneJsonValue(aggregate.currentJson),
  } satisfies AcceleratorRecordAggregateRecord;
}

function resolveDefaultFieldScopesForActorClass(
  actorClass: TrustPolicyActorClass | null,
) {
  switch (actorClass) {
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
      return [] as PortfolioFieldScope[];
  }
}

function resolveViewerActorClass(args: {
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  if (args.includeAllScopes) {
    return "platform_admin" as const;
  }
  if (args.actorClass) {
    return args.actorClass;
  }
  return args.tenantRole
    ? resolveTrustPolicyActorClassForTenantRole(args.tenantRole)
    : null;
}

function normalizeViewer(args: {
  viewer?: PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) : ResolvedAcceleratorPortfolioViewer {
  const actorClass = resolveViewerActorClass(args);
  const fieldScopes = args.includeAllScopes
    ? [...PORTFOLIO_FIELD_SCOPES]
    : mergePortfolioFieldScopes([
        ...resolveDefaultFieldScopesForActorClass(actorClass),
        ...(args.viewer?.scopes ?? []),
      ]);
  const actorAccessGates = actorClass
    ? getTrustPolicyActorPermissions(actorClass).canViewVisibility
    : [];
  const accessGates = Array.from(new Set([
    ...actorAccessGates,
    ...(args.viewer?.accessGates ?? []),
  ]));

  return {
    actorClass,
    fieldScopes,
    accessGates,
    provenanceViewer: {
      scopes: fieldScopes,
      accessGates,
    },
  };
}

function isRestrictiveDiscoverySafety(value: TenantDiscoverySafety) {
  return value === "never_discoverable"
    || value === "operator_only_discoverable"
    || value === "discoverable_after_operator_approval";
}

function resolveRuleRequiredScopes(rule: TrustPolicyFieldRule) {
  const restrictive = isRestrictiveDiscoverySafety(rule.tenantDiscoverySafety);
  const scopes: PortfolioFieldScope[] = [];

  if (
    rule.visibility === "founder_private"
    || (rule.containsSensitiveData && restrictive)
  ) {
    scopes.push("admin:legal_disclosure");
  }

  if (
    rule.visibility === "operator_only"
    || rule.visibility === "audit_only"
    || (!rule.containsSensitiveData && restrictive)
  ) {
    scopes.push("operator:internal_notes");
  }

  return mergePortfolioFieldScopes(scopes);
}

function canViewerAccessRule(args: {
  viewer: ResolvedAcceleratorPortfolioViewer;
  rule: TrustPolicyFieldRule;
}) {
  const requiredScopes = resolveRuleRequiredScopes(args.rule);
  if (requiredScopes.length === 0) {
    return true;
  }

  const viewerScopes = new Set(args.viewer.fieldScopes);
  return requiredScopes.every((scope) => viewerScopes.has(scope));
}

function buildRedactionForRule(args: {
  path: string;
  rule: TrustPolicyFieldRule;
}) : PortfolioViewerRedaction {
  const requiredScopes = resolveRuleRequiredScopes(args.rule);
  const visibilityReason = args.rule.visibility === "founder_private"
    || args.rule.visibility === "operator_only"
    || args.rule.visibility === "audit_only"
    ? args.rule.visibility
    : args.rule.tenantDiscoverySafety;

  return {
    path: args.path,
    reason: visibilityReason,
    requiredScopes,
  };
}

function projectCanonicalJsonForViewer(args: {
  value: unknown;
  path?: string;
  viewer: ResolvedAcceleratorPortfolioViewer;
  redactions: PortfolioViewerRedaction[];
}) : unknown {
  const path = args.path?.trim() ?? "";
  const record = asRecord(args.value);

  if (Array.isArray(args.value) || !record) {
    if (!path) {
      return cloneJsonValue(args.value);
    }

    const rule = resolvePortfolioCanonicalFieldPolicyRule(path);
    if (!isMeaningfulValue(args.value) || canViewerAccessRule({ viewer: args.viewer, rule })) {
      return cloneJsonValue(args.value);
    }

    args.redactions.push(buildRedactionForRule({ path, rule }));
    return undefined;
  }

  const next = Object.entries(record).reduce<JsonRecord>((acc, [key, entry]) => {
    const childPath = path ? `${path}.${key}` : key;
    const projected = projectCanonicalJsonForViewer({
      value: entry,
      path: childPath,
      viewer: args.viewer,
      redactions: args.redactions,
    });
    if (typeof projected !== "undefined") {
      acc[key] = projected;
    }
    return acc;
  }, {});

  return Object.keys(next).length > 0 ? next : undefined;
}

function projectAggregateCurrentJsonForViewer(args: {
  currentJson: AcceleratorRecordJsonRecord;
  viewer: ResolvedAcceleratorPortfolioViewer;
  redactions: PortfolioViewerRedaction[];
}) {
  const projected = projectCanonicalJsonForViewer({
    value: args.currentJson,
    viewer: args.viewer,
    redactions: args.redactions,
  });

  return asRecord(projected) ?? {};
}

function projectMutationForViewer(args: {
  mutation: AcceleratorRecordFieldMutation;
  viewer: ResolvedAcceleratorPortfolioViewer;
  redactions: PortfolioViewerRedaction[];
}) {
  const rule = resolvePortfolioCanonicalFieldPolicyRule(args.mutation.fieldPath);
  if (canViewerAccessRule({ viewer: args.viewer, rule })) {
    return args.mutation;
  }

  args.redactions.push(buildRedactionForRule({
    path: args.mutation.fieldPath,
    rule,
  }));
  return null;
}

function projectProposalForViewer(args: {
  proposal: AcceleratorRecordProposal;
  viewer: ResolvedAcceleratorPortfolioViewer;
  redactions: PortfolioViewerRedaction[];
}): AcceleratorRecordProposal | null {
  const allowedFieldPaths = args.proposal.proposedFieldPaths.filter((fieldPath) => {
    const rule = resolvePortfolioCanonicalFieldPolicyRule(fieldPath);
    const allowed = canViewerAccessRule({ viewer: args.viewer, rule });
    if (!allowed) {
      args.redactions.push(buildRedactionForRule({
        path: fieldPath,
        rule,
      }));
    }
    return allowed;
  });
  const proposalPatchRedactions: PortfolioViewerRedaction[] = [];
  const projectedPatch = asRecord(projectCanonicalJsonForViewer({
    value: args.proposal.proposedPatchJson,
    viewer: args.viewer,
    redactions: proposalPatchRedactions,
  })) ?? {};
  args.redactions.push(...proposalPatchRedactions);

  if (allowedFieldPaths.length === 0 || Object.keys(projectedPatch).length === 0) {
    return null;
  }

  return {
    ...args.proposal,
    summary: allowedFieldPaths.length === args.proposal.proposedFieldPaths.length
      ? args.proposal.summary
      : null,
    proposedFieldPaths: allowedFieldPaths,
    proposedPatchJson: projectedPatch,
  } satisfies AcceleratorRecordProposal;
}

function projectEvidenceForViewer(evidence: AcceleratorRecordEvidence) {
  return {
    ...evidence,
    contentText: null,
  } satisfies AcceleratorRecordEvidence;
}

function filterRedactedLinks(args: {
  links: TenantPortfolioIndexRecord["links"];
  originalDataPack?: AcceleratorDataPack | null;
  projectedDataPack?: AcceleratorDataPack | null;
}) {
  const originalDemoUrl = readString(args.originalDataPack?.startup.demoUrl);
  const projectedDemoUrl = readString(args.projectedDataPack?.startup.demoUrl);
  if (!originalDemoUrl || originalDemoUrl === projectedDemoUrl) {
    return [...args.links];
  }

  return args.links.filter((link) => link.href !== originalDemoUrl);
}

function dedupeRedactions(redactions: readonly PortfolioViewerRedaction[]) {
  const seen = new Set<string>();
  const result: PortfolioViewerRedaction[] = [];

  for (const redaction of redactions) {
    const key = `${redaction.path}:${redaction.requiredScopes.join(",")}:${redaction.reason}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(redaction);
  }

  return result.sort((left, right) => left.path.localeCompare(right.path));
}

export function projectPortfolioStateForViewer(args: {
  allowedState: Record<string, unknown>;
  gatedState: Record<string, unknown>;
  provenance: Record<string, PortfolioFieldProvenance>;
  viewerScopes: ReadonlySet<string>;
}) {
  const state = cloneJsonValue(args.allowedState);
  const gatedRedactions: Record<string, {
    reason: string;
    requiredScopes: string[];
  }> = {};

  for (const [path, value] of Object.entries(args.gatedState)) {
    const provenance = args.provenance[path];
    const requiredScopes = provenance?.requiredScopes?.length
      ? mergePortfolioFieldScopes(provenance.requiredScopes)
      : resolveRuleRequiredScopes(resolvePortfolioCanonicalFieldPolicyRule(path));
    const accessGate = readString(provenance?.accessGate)
      ?? resolvePortfolioCanonicalFieldAccessGate(path);
    const canViewScopes = requiredScopes.every((scope) => args.viewerScopes.has(scope));
    const canViewGate = !accessGate || args.viewerScopes.has(accessGate);

    if (canViewScopes && canViewGate) {
      state[path] = cloneJsonValue(value);
      continue;
    }

    gatedRedactions[path] = {
      reason: accessGate ?? resolvePortfolioCanonicalFieldPolicyRule(path).visibility,
      requiredScopes: [...requiredScopes],
    };
  }

  return {
    state,
    gatedRedactions,
  };
}

export function resolveAcceleratorPortfolioViewer(args: {
  viewer?: PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  return normalizeViewer(args);
}

export function projectPortfolioStoredStateForViewer(args: {
  storedState?: PortfolioStoredState | null;
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
}) {
  const provenanceViewer = "provenanceViewer" in (args.viewer ?? {})
    ? (args.viewer as ResolvedAcceleratorPortfolioViewer).provenanceViewer
    : args.viewer ?? null;

  return filterPortfolioStoredStateForViewer({
    storedState: args.storedState,
    viewer: provenanceViewer,
  });
}

export function projectAcceleratorDataPackForViewer(args: {
  dataPack: AcceleratorDataPack;
  gatedCanonicalValues?: Record<string, unknown> | null;
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  const viewer = "provenanceViewer" in (args.viewer ?? {})
    ? args.viewer as ResolvedAcceleratorPortfolioViewer
    : normalizeViewer({
        viewer: args.viewer as PortfolioProvenanceViewer | null | undefined,
        actorClass: args.actorClass,
        tenantRole: args.tenantRole,
        includeAllScopes: args.includeAllScopes,
      });
  const projectedDataPack = normalizeAcceleratorDataPack(
    args.dataPack,
    readString(args.dataPack.startup.name) ?? "Startup",
  );
  const record = projectedDataPack as unknown as JsonRecord;
  const gatedCanonicalValues = asRecord(args.gatedCanonicalValues) ?? {};
  const allowedState: Record<string, unknown> = {};
  const gatedState: Record<string, unknown> = {};

  for (const field of PACKET_FIELD_PROJECTIONS) {
    const value = Object.prototype.hasOwnProperty.call(gatedCanonicalValues, field.canonicalPath)
      ? gatedCanonicalValues[field.canonicalPath]
      : readRecordPath(record, field.dataPackPath);
    if (!isMeaningfulValue(value)) {
      continue;
    }

    allowedState[field.canonicalPath] = cloneJsonValue(field.emptyValue);
    gatedState[field.canonicalPath] = cloneJsonValue(value);
  }

  const projectedState = projectPortfolioStateForViewer({
    allowedState,
    gatedState,
    provenance: {},
    viewerScopes: new Set<string>([
      ...viewer.accessGates,
      ...viewer.fieldScopes,
    ]),
  });

  for (const field of PACKET_FIELD_PROJECTIONS) {
    if (!Object.prototype.hasOwnProperty.call(projectedState.state, field.canonicalPath)) {
      continue;
    }
    writeRecordPath(record, field.dataPackPath, projectedState.state[field.canonicalPath]);
  }

  projectedDataPack.conflictMarkers = (projectedDataPack.conflictMarkers ?? [])
    .filter((marker) => canViewerAccessRule({
      viewer,
      rule: resolvePortfolioCanonicalFieldPolicyRule(marker.canonicalPath),
    }));

  return {
    dataPack: projectedDataPack,
    redactions: dedupeRedactions(
      Object.entries(projectedState.gatedRedactions).map(([path, redaction]) => ({
        path,
        reason: redaction.reason,
        requiredScopes: mergePortfolioFieldScopes(redaction.requiredScopes as PortfolioFieldScope[]),
      })),
    ),
  };
}

export function projectTenantPortfolioIndexRecordForViewer(args: {
  record: TenantPortfolioIndexRecord;
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  const viewer = "provenanceViewer" in (args.viewer ?? {})
    ? args.viewer as ResolvedAcceleratorPortfolioViewer
    : normalizeViewer({
        viewer: args.viewer as PortfolioProvenanceViewer | null | undefined,
        actorClass: args.actorClass,
        tenantRole: args.tenantRole,
        includeAllScopes: args.includeAllScopes,
      });
  const rawDataPackProjection = args.record.rawDataPack
    ? projectAcceleratorDataPackForViewer({
        dataPack: args.record.rawDataPack,
        viewer,
      })
    : null;
  const redactions = rawDataPackProjection ? [...rawDataPackProjection.redactions] : [];
  const nextRecord: TenantPortfolioIndexRecord = {
    ...args.record,
    industries: [...args.record.industries],
    openTo: [...args.record.openTo],
    supportAreas: [...args.record.supportAreas],
    supportQuestions: [...args.record.supportQuestions],
    mentorExpertise: [...args.record.mentorExpertise],
    expertiseOffered: [...args.record.expertiseOffered],
    peerTopics: [...args.record.peerTopics],
    strengths: [...args.record.strengths],
    growthAreas: [...args.record.growthAreas],
    goals: [...args.record.goals],
    qualitiesSought: [...args.record.qualitiesSought],
    currentTools: [...args.record.currentTools],
    links: filterRedactedLinks({
      links: args.record.links,
      originalDataPack: args.record.rawDataPack ?? null,
      projectedDataPack: rawDataPackProjection?.dataPack ?? null,
    }),
    rawDataPack: rawDataPackProjection?.dataPack ?? args.record.rawDataPack ?? undefined,
  };

  const fieldKeys = Object.keys(TENANT_INDEX_FIELD_DEFAULTS) as TenantPortfolioIndexFieldKey[];
  for (const fieldKey of fieldKeys) {
    const rule = resolveTenantIndexFieldPolicyRule(fieldKey);
    if (canViewerAccessRule({ viewer, rule })) {
      continue;
    }

    nextRecord[fieldKey] = cloneJsonValue(TENANT_INDEX_FIELD_DEFAULTS[fieldKey]) as never;
    redactions.push(buildRedactionForRule({
      path: fieldKey,
      rule,
    }));
  }

  return {
    record: nextRecord,
    redactions: dedupeRedactions(redactions),
  };
}

export function projectTenantPortfolioIndexForViewer(args: {
  index: TenantPortfolioIndex;
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  const viewer = "provenanceViewer" in (args.viewer ?? {})
    ? args.viewer as ResolvedAcceleratorPortfolioViewer
    : normalizeViewer({
        viewer: args.viewer as PortfolioProvenanceViewer | null | undefined,
        actorClass: args.actorClass,
        tenantRole: args.tenantRole,
        includeAllScopes: args.includeAllScopes,
      });
  const allRedactions: PortfolioViewerRedaction[] = [];
  const records = args.index.records.map((record) => {
    const projected = projectTenantPortfolioIndexRecordForViewer({
      record,
      viewer,
    });
    allRedactions.push(...projected.redactions);
    return projected.record;
  });

  return {
    index: {
      ...args.index,
      records,
      recordCount: records.length,
    } satisfies TenantPortfolioIndex,
    redactions: dedupeRedactions(allRedactions),
  };
}

export function projectAcceleratorRecordSnapshotForViewer(args: {
  snapshot?: AcceleratorRecordAggregateSnapshot | null;
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  const snapshot = args.snapshot ?? null;
  if (!snapshot) {
    return {
      snapshot: null,
      redactions: [],
    };
  }

  const viewer = "provenanceViewer" in (args.viewer ?? {})
    ? args.viewer as ResolvedAcceleratorPortfolioViewer
    : normalizeViewer({
        viewer: args.viewer as PortfolioProvenanceViewer | null | undefined,
        actorClass: args.actorClass,
        tenantRole: args.tenantRole,
        includeAllScopes: args.includeAllScopes,
      });
  const redactions: PortfolioViewerRedaction[] = [];
  const founderCurrent = cloneAggregateRecord(snapshot.founder?.current ?? null);
  const ventureCurrent = cloneAggregateRecord(snapshot.venture?.current ?? null);
  const programCurrent = cloneAggregateRecord(snapshot.program ?? null);
  const relationshipCurrent = cloneAggregateRecord(snapshot.relationship ?? null);

  if (founderCurrent) {
    founderCurrent.currentJson = projectAggregateCurrentJsonForViewer({
      currentJson: founderCurrent.currentJson,
      viewer,
      redactions,
    });
  }
  if (ventureCurrent) {
    ventureCurrent.currentJson = projectAggregateCurrentJsonForViewer({
      currentJson: ventureCurrent.currentJson,
      viewer,
      redactions,
    });
  }
  if (programCurrent) {
    programCurrent.currentJson = projectAggregateCurrentJsonForViewer({
      currentJson: programCurrent.currentJson,
      viewer,
      redactions,
    });
  }
  if (relationshipCurrent) {
    relationshipCurrent.currentJson = projectAggregateCurrentJsonForViewer({
      currentJson: relationshipCurrent.currentJson,
      viewer,
      redactions,
    });
  }

  const acceptedMutations = snapshot.acceptedMutations
    .map((mutation) => projectMutationForViewer({
      mutation,
      viewer,
      redactions,
    }))
    .filter((mutation): mutation is AcceleratorRecordFieldMutation => Boolean(mutation));
  const proposals = snapshot.proposals
    .map((proposal) => projectProposalForViewer({
      proposal,
      viewer,
      redactions,
    }))
    .filter((proposal): proposal is AcceleratorRecordProposal => Boolean(proposal));

  const evidence = snapshot.evidence.map((item) => projectEvidenceForViewer(item));
  const latestAppliedFieldSources = Object.fromEntries(
    Object.entries(snapshot.latestAppliedFieldSources).filter(([fieldPath]) => (
      canViewerAccessRule({
        viewer,
        rule: resolvePortfolioCanonicalFieldPolicyRule(fieldPath),
      })
    )),
  ) as Record<string, AcceleratorRecordCanonicalFieldSource>;
  const canViewFounderEmail = canViewerAccessRule({
    viewer,
    rule: resolvePortfolioCanonicalFieldPolicyRule("contact.email"),
  });

  return {
    snapshot: {
      ...snapshot,
      founder: snapshot.founder
        ? {
            ...snapshot.founder,
            email: canViewFounderEmail ? snapshot.founder.email ?? null : null,
            current: founderCurrent,
          }
        : null,
      venture: snapshot.venture
        ? {
            ...snapshot.venture,
            current: ventureCurrent,
          }
        : null,
      program: programCurrent,
      relationship: relationshipCurrent,
      evidence,
      acceptedMutations,
      latestAppliedFieldSources,
      proposals,
    } satisfies AcceleratorRecordAggregateSnapshot,
    redactions: dedupeRedactions(redactions),
  };
}

export function projectAcceleratorPublishedSnapshotForViewer(args: {
  snapshot: AcceleratorPublishedSnapshot;
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  const viewer = "provenanceViewer" in (args.viewer ?? {})
    ? args.viewer as ResolvedAcceleratorPortfolioViewer
    : normalizeViewer({
        viewer: args.viewer as PortfolioProvenanceViewer | null | undefined,
        actorClass: args.actorClass,
        tenantRole: args.tenantRole,
        includeAllScopes: args.includeAllScopes,
      });
  const { dataPack, redactions } = projectAcceleratorDataPackForViewer({
    dataPack: args.snapshot.acceleratorDataPack,
    viewer,
  });
  const portfolioState = projectPortfolioStoredStateForViewer({
    storedState: args.snapshot.portalLedger ?? args.snapshot.portfolioState ?? null,
    viewer,
  });
  const template = buildLoadedAcceleratorTemplateFromPublishedSnapshot(args.snapshot);
  const presentation = buildAcceleratorPresentation({
    template,
    dataPack,
  }) as AcceleratorPresentation;

  return {
    snapshot: {
      ...args.snapshot,
      acceleratorDataPack: dataPack,
      portalDataPack: dataPack,
      acceleratorPresentation: presentation,
      portfolioState,
      portalLedger: portfolioState,
    } satisfies AcceleratorPublishedSnapshot,
    redactions,
  };
}

export function summarizePortfolioViewerRedactions(
  redactions: readonly PortfolioViewerRedaction[],
  maxItems = 4,
) {
  void maxItems;
  const uniqueRedactions = dedupeRedactions(redactions);
  if (uniqueRedactions.length === 0) {
    return "";
  }

  return `${uniqueRedactions.length} access-restricted portfolio field${uniqueRedactions.length === 1 ? "" : "s"} omitted from this viewer context.`;
}
