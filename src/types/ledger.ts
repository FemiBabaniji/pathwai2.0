// ════════════════════════════════════════════════════════════════════════════
// Ledger types — typed slot values, stage exit criteria, document templates,
// and deliverables.
//
// These mirror the shapes declared in migrations 059 (tables) and 060 (RPCs).
// ════════════════════════════════════════════════════════════════════════════

import type { EngagementPhase } from "./engagement";

// ── Primitives ──────────────────────────────────────────────────────────────

export type SlotKey = string;

export type SlotValueStatus =
  | "active"
  | "pending_review"
  | "superseded"
  | "rejected";

export type SupersessionReasonCode =
  | "scope_changed"
  | "stakeholder_changed"
  | "client_corrected_value"
  | "extraction_error_corrected"
  | "clerical_fix"
  | "stage_regression"
  | "other";

export type SlotSourceType =
  | "manual"
  | "extraction"
  | "computed"
  | "import"
  | "api";

export type TemplateMode = "template_fill" | "outline_prose" | "fluid";

export type TemplateOutputFormat = "markdown" | "html" | "pdf" | "docx" | "text";

export type SigningProvider =
  | "docusign"
  | "dropbox_sign"
  | "pandadoc"
  | "adobe_sign"
  | "anvil"
  | "other";

export type DeliverableStatus =
  | "draft"
  | "awaiting_review"
  | "approved"
  | "sent"
  | "partially_signed"
  | "fully_signed"
  | "rejected"
  | "void"
  | "superseded";

// ── Slot definition (tenant registry) ────────────────────────────────────────

export type SlotDefinition = {
  id: string;
  tenantId: string;
  slotKey: SlotKey;
  displayLabel: string;
  displayGroup: string | null;
  valueSchemaJson: Record<string, unknown>;
  applicablePhases: EngagementPhase[];
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

// ── Slot value (append-only, supersession-tracked) ───────────────────────────

export type SlotProvenance = {
  sourceType: SlotSourceType;
  sourceRef: string | null;
  extractorId: string | null;
  extractorVersion: string | null;
  promptHash: string | null;
  observationId: string | null;
  actorId: string | null;
  automationAccountId: string | null;
};

export type SlotValue = {
  id: string;
  tenantId: string;
  engagementId: string;
  slotKey: SlotKey;
  valueJson: unknown;
  valueSummary: string | null;
  confidence: number | null;
  status: SlotValueStatus;
  reviewRequired: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  supersedesValueId: string | null;
  supersededByValueId: string | null;
  supersededAt: string | null;
  supersessionReasonCode: SupersessionReasonCode | null;
  supersessionReasonText: string | null;
  provenance: SlotProvenance;
  eventId: string | null;
  createdAt: string;
  updatedAt: string;
};

// ── Readable state (ledger_get_readable_state RPC return) ────────────────────

export type LedgerReadableSlot = {
  slot_key: SlotKey;
  slot_value_id: string;
  display_label: string | null;
  display_group: string | null;
  value_json: unknown;
  value_summary: string | null;
  confidence: number | null;
  source_type: SlotSourceType;
  source_ref: string | null;
  extractor_id: string | null;
  extractor_version: string | null;
  observation_id: string | null;
  supersedes_value_id: string | null;
  created_at: string;
  review_required: boolean;
};

export type LedgerPendingReview = {
  slot_key: SlotKey;
  slot_value_id: string;
  display_label: string | null;
  value_summary: string | null;
  confidence: number | null;
  source_type: SlotSourceType;
  observation_id: string | null;
  created_at: string;
};

export type LedgerStats = {
  slots_populated: number;
  slots_superseded: number;
  slots_pending_review: number;
  last_write_at: string | null;
};

export type LedgerReadableState = {
  engagement_id: string;
  phase: EngagementPhase;
  slots: LedgerReadableSlot[];
  pending_reviews: LedgerPendingReview[];
  stats: LedgerStats;
};

// ── Stage exit criteria ──────────────────────────────────────────────────────

export type StageExitCriteria = {
  id: string;
  tenantId: string;
  fromPhase: EngagementPhase;
  toPhase: EngagementPhase;
  requiredSlotKeys: SlotKey[];
  requiredTemplateKeys: string[];
  minConfidence: number;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ExitCriteriaCheckResult = {
  ok: boolean;
  has_criteria: boolean;
  from_phase: EngagementPhase;
  to_phase: EngagementPhase;
  missing_slot_keys: SlotKey[];
  low_confidence_slot_keys: SlotKey[];
  missing_template_keys: string[];
  pending_review_slot_keys: SlotKey[];
  min_confidence: number | null;
};

// ── Document templates ───────────────────────────────────────────────────────

export type DocumentTemplate = {
  id: string;
  tenantId: string;
  templateKey: string;
  displayName: string;
  description: string | null;
  mode: TemplateMode;
  applicablePhases: EngagementPhase[];
  requiredSlotKeys: SlotKey[];
  optionalSlotKeys: SlotKey[];
  promptTemplate: string | null;
  outputFormat: TemplateOutputFormat;
  signable: boolean;
  signingProvider: SigningProvider | null;
  metadataJson: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SlotReadinessStatus = "ready" | "awaiting_review" | "missing";

export type SlotReadiness = {
  slot_key: SlotKey;
  status: SlotReadinessStatus;
  required: boolean;
  slot_value_id?: string;
  value_summary?: string | null;
  confidence?: number | null;
  last_status?: SlotValueStatus;
};

export type TemplateReadiness = {
  template_key: string;
  display_name: string;
  mode: TemplateMode;
  applicable_to_current_phase: boolean;
  ready: boolean;
  required_total: number;
  required_ready: number;
  required_missing: number;
  required_pending_review: number;
  slot_readiness: SlotReadiness[];
};

// ── Deliverables ─────────────────────────────────────────────────────────────

export type DeliverableSigner = {
  email: string;
  name?: string;
  role?: string;
  status?: "pending" | "signed" | "declined";
  signedAt?: string;
};

export type Deliverable = {
  id: string;
  tenantId: string;
  engagementId: string;
  templateKey: string;
  templateId: string | null;
  documentRunId: string | null;
  status: DeliverableStatus;
  versionLabel: string | null;
  contentUrl: string | null;
  contentHash: string | null;
  envelopeId: string | null;
  signersJson: DeliverableSigner[];
  signedAt: string | null;
  auditTrailUrl: string | null;
  slotSnapshotJson: Record<string, unknown>;
  missingSlotKeys: SlotKey[];
  overrideReason: string | null;
  supersedesDeliverableId: string | null;
  supersededByDeliverableId: string | null;
  eventId: string | null;
  requestedBy: string | null;
  automationAccountId: string | null;
  createdAt: string;
  updatedAt: string;
};

// ── RPC input/output contracts ───────────────────────────────────────────────

export type RecordSlotValueInput = {
  engagementId: string;
  slotKey: SlotKey;
  valueJson: unknown;
  valueSummary?: string;
  confidence?: number;
  sourceType?: SlotSourceType;
  sourceRef?: string;
  extractorId?: string;
  extractorVersion?: string;
  promptHash?: string;
  observationId?: string;
  status?: "active" | "pending_review";
  reviewRequired?: boolean;
  supersessionReasonCode?: SupersessionReasonCode;
  supersessionReasonText?: string;
  actorId?: string;
  automationAccountId?: string;
};

export type RecordSlotValueResult = {
  slot_value_id: string;
  event_id: string;
  superseded_value_id: string | null;
  status: SlotValueStatus;
};

export type ResolveSlotReviewInput = {
  slotValueId: string;
  resolution: "approved" | "rejected";
  actorId?: string;
  reasonText?: string;
};

export type ResolveSlotReviewResult = {
  slot_value_id: string;
  resolution: "approved" | "rejected";
  superseded_value_id: string | null;
  event_id: string;
};

export type AdvancePhaseInput = {
  engagementId: string;
  toPhase: EngagementPhase;
  reason?: string;
  actorId?: string;
  override?: boolean;
  overrideReason?: string;
  automationAccountId?: string;
};

export type AdvancePhaseResult = {
  ok: boolean;
  from_phase: EngagementPhase;
  to_phase: EngagementPhase;
  overridden: boolean;
  exit_check: ExitCriteriaCheckResult;
  event_id: string;
};

export type AttachDeliverableInput = {
  engagementId: string;
  templateKey: string;
  status?: DeliverableStatus;
  documentRunId?: string;
  contentUrl?: string;
  contentHash?: string;
  versionLabel?: string;
  slotSnapshotJson?: Record<string, unknown>;
  missingSlotKeys?: SlotKey[];
  overrideReason?: string;
  actorId?: string;
  automationAccountId?: string;
};

export type AttachDeliverableResult = {
  deliverable_id: string;
  event_id: string;
  status: DeliverableStatus;
};

export type UpdateDeliverableStatusInput = {
  deliverableId: string;
  toStatus: DeliverableStatus;
  envelopeId?: string;
  signersJson?: DeliverableSigner[];
  auditTrailUrl?: string;
  signedAt?: string;
  actorId?: string;
  automationAccountId?: string;
};

export type UpdateDeliverableStatusResult = {
  deliverable_id: string;
  from_status: DeliverableStatus;
  to_status: DeliverableStatus;
  event_id: string;
};

// ── Ledger-specific engagement event types ───────────────────────────────────
// These extend the EngagementEventType union in engagement-events.ts. When the
// main union is regenerated, include these keys.

export type LedgerEngagementEventType =
  | "ledger_slot_recorded"
  | "ledger_slot_review_resolved"
  | "ledger_deliverable_attached"
  | "ledger_deliverable_status_changed";

export type LedgerSlotRecordedPayload = {
  slot_key: SlotKey;
  slot_value_id: string;
  value_summary: string | null;
  confidence: number | null;
  source_type: SlotSourceType;
  source_ref: string | null;
  status: SlotValueStatus;
  review_required: boolean;
  supersedes_value_id: string | null;
  supersession_reason_code: SupersessionReasonCode | null;
};

export type LedgerSlotReviewResolvedPayload = {
  slot_key: SlotKey;
  slot_value_id: string;
  resolution: "approved" | "rejected";
  reason_text: string | null;
  superseded_value_id: string | null;
};

export type LedgerDeliverableAttachedPayload = {
  deliverable_id: string;
  template_key: string;
  status: DeliverableStatus;
  document_run_id: string | null;
  version_label: string | null;
  missing_slot_keys: SlotKey[];
  override_reason: string | null;
};

export type LedgerDeliverableStatusChangedPayload = {
  deliverable_id: string;
  template_key: string;
  from_status: DeliverableStatus;
  to_status: DeliverableStatus;
  envelope_id: string | null;
  signed_at: string | null;
};
