import {
  ACCELERATOR_RECORD_CANONICAL_FIELD_PATHS,
  ACCELERATOR_RECORD_TOP_LEVEL_DOMAINS,
  type AcceleratorRecordCanonicalFieldPath,
  type AcceleratorRecordTopLevelDomain,
} from "@/lib/accelerator/records/constants";

export type AcceleratorRecordJsonRecord = Record<string, unknown>;

export type AcceleratorRecordAggregateOwner =
  | "founder"
  | "venture"
  | "program"
  | "relationship";

export type AcceleratorRecordEvidenceSourceKind =
  | "portal_profile_update"
  | "questionnaire_submission"
  | "context_submission"
  | "proposal_review"
  | "operator_note"
  | "document_context"
  | "crawl_snapshot"
  | "manual_crud"
  | "projection_refresh"
  | "field_gating_apply"
  | "field_gating_revoke";

export type AcceleratorRecordProposalStatus =
  | "draft"
  | "proposed"
  | "edited"
  | "confirmed"
  | "rejected"
  | "reverted";

export type AcceleratorRecordMutationStatus =
  | "applied"
  | "reverted";

export type AcceleratorRecordCrawlSourceScope =
  | "attached_url"
  | "founder_domain";

export type AcceleratorRecordCrawlSourceStatus =
  | "active"
  | "paused"
  | "error";

export {
  ACCELERATOR_RECORD_CANONICAL_FIELD_PATHS,
  ACCELERATOR_RECORD_TOP_LEVEL_DOMAINS,
};
export type {
  AcceleratorRecordCanonicalFieldPath,
  AcceleratorRecordTopLevelDomain,
};

export type AcceleratorRecordCanonicalFieldDefinition = {
  path: AcceleratorRecordCanonicalFieldPath;
  owner: AcceleratorRecordAggregateOwner;
  domain: AcceleratorRecordTopLevelDomain;
  label: string;
};

export type AcceleratorRecordIdentityLink = {
  tenantId: string;
  portalId: string;
  portalSlug: string | null;
  portalName: string | null;
  founderId: string;
  ventureId: string;
  founderRole: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AcceleratorRecordAggregateRecord = {
  schemaVersion: number;
  currentJson: AcceleratorRecordJsonRecord;
  updatedAt: string | null;
};

export type AcceleratorRecordEntitySummary = {
  id: string;
  displayName: string | null;
  email?: string | null;
  website?: string | null;
  lastActivityAt: string | null;
  current: AcceleratorRecordAggregateRecord | null;
};

export type AcceleratorRecordEvidence = {
  id: string;
  tenantId: string;
  portalId: string | null;
  founderId: string | null;
  ventureId: string | null;
  sourceKind: AcceleratorRecordEvidenceSourceKind;
  externalSourceId: string | null;
  sourceLabel: string | null;
  sourceUrl: string | null;
  fileRef: string | null;
  summary: string | null;
  contentText: string | null;
  actorId: string | null;
  actorType: "user" | "system" | "operator" | null;
  deterministic: boolean;
  metadataJson: AcceleratorRecordJsonRecord;
  processedAt: string | null;
  createdAt: string | null;
};

export type AcceleratorRecordFieldMutation = {
  id: string;
  tenantId: string;
  portalId: string | null;
  founderId: string | null;
  ventureId: string | null;
  evidenceId: string | null;
  fieldPath: string;
  valueJson: unknown;
  previousValueJson: unknown;
  mutationSource: AcceleratorRecordEvidenceSourceKind | string;
  mutationStatus: AcceleratorRecordMutationStatus;
  actorId: string | null;
  actorType: "user" | "system" | "operator" | null;
  appliedAt: string | null;
  createdAt: string | null;
};

export type AcceleratorRecordCanonicalFieldSource = {
  mutationSource: AcceleratorRecordEvidenceSourceKind | string;
  appliedAt: string | null;
  verificationStatus: "verified" | "unverified";
};

export type AcceleratorRecordProposal = {
  id: string;
  tenantId: string;
  portalId: string | null;
  founderId: string | null;
  ventureId: string | null;
  evidenceId: string | null;
  sourceSubmissionId: string | null;
  proposalStatus: AcceleratorRecordProposalStatus;
  summary: string | null;
  proposedFieldPaths: readonly string[];
  proposedPatchJson: AcceleratorRecordJsonRecord;
  metadataJson: AcceleratorRecordJsonRecord;
  provider: string | null;
  model: string | null;
  actorUserId: string | null;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  decisionNote: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AcceleratorRecordCrawlSource = {
  id: string;
  tenantId: string;
  portalId: string | null;
  founderId: string | null;
  ventureId: string | null;
  label: string;
  sourceUrl: string;
  normalizedHost: string | null;
  sourceScope: AcceleratorRecordCrawlSourceScope;
  status: AcceleratorRecordCrawlSourceStatus;
  lastCrawledAt: string | null;
  nextCrawlAt: string | null;
  lastSnapshotAt: string | null;
  lastError: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AcceleratorRecordCrawlSnapshot = {
  id: string;
  tenantId: string;
  portalId: string | null;
  founderId: string | null;
  ventureId: string | null;
  crawlSourceId: string;
  contentHash: string | null;
  status: "ready" | "unsupported" | "error";
  title: string | null;
  contentText: string | null;
  contentType: string | null;
  fetchedAt: string | null;
  processedAt: string | null;
  metadataJson: AcceleratorRecordJsonRecord;
  createdAt: string | null;
};

export type AcceleratorRecordAggregateSnapshot = {
  tenantId: string;
  portalId: string | null;
  portalSlug: string | null;
  portalName: string | null;
  link: AcceleratorRecordIdentityLink | null;
  founder: AcceleratorRecordEntitySummary | null;
  venture: AcceleratorRecordEntitySummary | null;
  program: AcceleratorRecordAggregateRecord | null;
  relationship: AcceleratorRecordAggregateRecord | null;
  evidence: readonly AcceleratorRecordEvidence[];
  acceptedMutations: readonly AcceleratorRecordFieldMutation[];
  latestAppliedFieldSources: Readonly<Record<string, AcceleratorRecordCanonicalFieldSource>>;
  proposals: readonly AcceleratorRecordProposal[];
  crawlSources: readonly AcceleratorRecordCrawlSource[];
};

export type AcceleratorRecordReviewDecision = {
  action: "save_edit" | "confirm" | "reject" | "revert";
  actorUserId: string;
  decisionNote?: string | null;
  approvedPatchJson?: AcceleratorRecordJsonRecord | null;
};

export type AcceleratorRecordSearchResult = {
  portalId: string | null;
  founderId: string | null;
  ventureId: string | null;
  founderName: string | null;
  startupName: string | null;
  stage: string | null;
  cohort: string | null;
  website: string | null;
  summary: string | null;
  pendingProposalCount: number;
  recentEvidenceCount: number;
  snapshot: AcceleratorRecordAggregateSnapshot;
};
