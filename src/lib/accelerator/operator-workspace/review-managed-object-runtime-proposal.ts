import type { ManagedObjectFieldBag, ManagedObjectState } from "@/lib/accelerator/managed-objects";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

type RuntimeProposalReviewDb = {
  from: (table: string) => any;
  rpc?: (...args: any[]) => any;
};

export type ManagedObjectRuntimeProposalReviewAction =
  | "approve"
  | "reject"
  | "request_replay"
  | "escalate";

type RuntimeProposalStatus = "pending_review" | "approved" | "rejected" | "superseded";

type RuntimeProposalRow = {
  proposal_id: string;
  tenant_id: string;
  tenant_uuid: string;
  managed_object_id: string;
  session_id: string;
  output_id: string;
  proposal_kind: "runtime_action" | "deliverable_request" | "source_attachment";
  requested_action: string;
  target_state: ManagedObjectState;
  status: RuntimeProposalStatus;
  review_required: boolean;
  policy_decision_json: Record<string, unknown>;
  lineage_json: Record<string, unknown>;
  receipt_id: string;
  created_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
};

type ManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string;
  tenant_uuid: string;
  current_state: ManagedObjectState;
  canonical_fields_json: ManagedObjectFieldBag;
  source_refs_json: readonly string[];
};

type ToolSessionRow = {
  session_id: string;
  tenant_id: string;
  tenant_uuid: string;
  actor_id: string;
  tool_id: string;
  grant_id: string;
  status: "running" | "output_received" | "proposal_pending" | "ended" | "failed";
  selected_context_packet_ids_json: readonly string[];
  returned_output_ids_json: readonly string[];
  receipt_ids_json: readonly string[];
};

type ToolOutputRow = {
  output_id: string;
  tenant_id: string;
  tenant_uuid: string;
  session_id: string;
  actor_id: string;
  tool_id: string;
  output_kind: "proposal" | "deliverable_request" | "source_attachment";
  output_json: Record<string, unknown>;
  source_refs_json: readonly string[];
  input_hash: string;
  output_hash: string;
  receipt_id: string | null;
  received_at: string | null;
};

export type ManagedObjectRuntimeProposalReviewResult = {
  schema: "coarray.production_console.runtime_proposal_review";
  version: 1;
  action: ManagedObjectRuntimeProposalReviewAction;
  proposalId: string;
  receiptId: string;
  runtimeDecision: "approved" | "rejected" | "replay_requested" | "escalated";
  status: RuntimeProposalStatus;
};

export async function reviewManagedObjectRuntimeProposal(args: {
  action: ManagedObjectRuntimeProposalReviewAction;
  db: RuntimeProposalReviewDb;
  note?: string | null;
  now?: () => string;
  proposalId: string;
  reviewerActorId: string;
  tenantId: string;
}): Promise<ManagedObjectRuntimeProposalReviewResult> {
  const reviewerActorId = readString(args.reviewerActorId);
  if (!reviewerActorId) {
    throw new Error("Production Console runtime proposal review requires a reviewer actor id.");
  }

  const reviewedAt = (args.now ?? (() => new Date().toISOString()))();
  const proposal = await requireRuntimeProposal(args.db, args.tenantId, args.proposalId);
  if (proposal.status !== "pending_review") {
    throw new Error(`Runtime proposal ${args.proposalId} is not pending review; current status is ${proposal.status}.`);
  }

  const object = await requireManagedObjectRow(args.db, args.tenantId, proposal.managed_object_id);
  const session = await requireToolSessionRow(args.db, args.tenantId, proposal.session_id);
  const output = await requireToolOutputRow(args.db, args.tenantId, proposal.output_id);
  assertRuntimeProposalLineage({ object, output, proposal, session });

  const runtimeDecision = runtimeDecisionForAction(args.action);
  const nextStatus = statusForAction(args.action);
  const note = readString(args.note);
  const inputHash = hashAcceleratorPrimitiveValue({
    action: args.action,
    originalReceiptId: proposal.receipt_id,
    proposalId: proposal.proposal_id,
    reviewerActorId,
    tenantId: args.tenantId,
  });
  const outputHash = hashAcceleratorPrimitiveValue({
    action: args.action,
    currentObjectState: object.current_state,
    note,
    outputId: output.output_id,
    proposalStatus: proposal.status,
    reviewedAt,
    runtimeDecision,
  });
  const receiptId = `managed_object_receipt_${hashAcceleratorPrimitiveValue({
    action: args.action,
    inputHash,
    outputHash,
    proposalId: proposal.proposal_id,
    reviewedAt,
    reviewerActorId,
  }).slice(0, 32)}`;
  const reviewLineage = buildReviewLineage({
    action: args.action,
    note,
    object,
    output,
    proposal,
    receiptId,
    reviewedAt,
    reviewerActorId,
    runtimeDecision,
    session,
  });
  if (!args.db.rpc) {
    throw new Error("Production Console runtime proposal review requires the atomic database RPC review_accelerator_managed_object_runtime_proposal.");
  }

  const commit = await args.db.rpc("review_accelerator_managed_object_runtime_proposal", {
    p_action: args.action,
    p_input_hash: inputHash,
    p_next_status: nextStatus,
    p_output_hash: outputHash,
    p_proposal_id: proposal.proposal_id,
    p_receipt_id: receiptId,
    p_review_lineage: reviewLineage,
    p_review_note: note,
    p_reviewed_at: reviewedAt,
    p_reviewer_actor_id: reviewerActorId,
    p_runtime_decision: runtimeDecision,
    p_tenant_id: args.tenantId,
  });
  if (commit.error) {
    throw new Error(readError(commit.error, "Failed to atomically review runtime proposal from Production Console."));
  }

  return {
    schema: "coarray.production_console.runtime_proposal_review",
    version: 1,
    action: args.action,
    proposalId: proposal.proposal_id,
    receiptId,
    runtimeDecision,
    status: nextStatus,
  };
}

function runtimeDecisionForAction(action: ManagedObjectRuntimeProposalReviewAction) {
  switch (action) {
    case "approve":
      return "approved" as const;
    case "reject":
      return "rejected" as const;
    case "request_replay":
      return "replay_requested" as const;
    default:
      return "escalated" as const;
  }
}

function statusForAction(action: ManagedObjectRuntimeProposalReviewAction): RuntimeProposalStatus {
  switch (action) {
    case "approve":
      return "approved";
    case "reject":
      return "rejected";
    case "request_replay":
      return "superseded";
    default:
      return "pending_review";
  }
}

async function requireRuntimeProposal(
  db: RuntimeProposalReviewDb,
  tenantId: string,
  proposalId: string,
): Promise<RuntimeProposalRow> {
  const { data, error } = await db
    .from("accelerator_managed_object_runtime_proposals")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("proposal_id", proposalId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load runtime proposal."));
  const proposal = parseRuntimeProposal(data);
  if (!proposal) throw new Error(`Runtime proposal ${proposalId} was not found.`);
  return proposal;
}

async function requireManagedObjectRow(
  db: RuntimeProposalReviewDb,
  tenantId: string,
  managedObjectId: string,
): Promise<ManagedObjectRow> {
  const { data, error } = await db
    .from("accelerator_managed_objects")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("managed_object_id", managedObjectId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load managed object for runtime proposal review."));
  const object = parseManagedObjectRow(data);
  if (!object) throw new Error(`Managed object ${managedObjectId} was not found for runtime proposal review.`);
  return object;
}

async function requireToolSessionRow(
  db: RuntimeProposalReviewDb,
  tenantId: string,
  sessionId: string,
): Promise<ToolSessionRow> {
  const { data, error } = await db
    .from("accelerator_tool_sessions")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("session_id", sessionId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load tool session for runtime proposal review."));
  const session = parseToolSessionRow(data);
  if (!session) throw new Error(`Tool session ${sessionId} was not found for runtime proposal review.`);
  return session;
}

async function requireToolOutputRow(
  db: RuntimeProposalReviewDb,
  tenantId: string,
  outputId: string,
): Promise<ToolOutputRow> {
  const { data, error } = await db
    .from("accelerator_tool_session_outputs")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("output_id", outputId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load tool output for runtime proposal review."));
  const output = parseToolOutputRow(data);
  if (!output) throw new Error(`Tool output ${outputId} was not found for runtime proposal review.`);
  return output;
}

function assertRuntimeProposalLineage(args: {
  object: ManagedObjectRow;
  output: ToolOutputRow;
  proposal: RuntimeProposalRow;
  session: ToolSessionRow;
}) {
  if (args.object.tenant_id !== args.proposal.tenant_id || args.object.tenant_uuid !== args.proposal.tenant_uuid) {
    throw new Error("Runtime proposal managed object does not match the proposal tenant.");
  }
  if (args.session.tenant_id !== args.proposal.tenant_id || args.session.tenant_uuid !== args.proposal.tenant_uuid) {
    throw new Error("Runtime proposal tool session does not match the proposal tenant.");
  }
  if (args.output.tenant_id !== args.proposal.tenant_id || args.output.tenant_uuid !== args.proposal.tenant_uuid) {
    throw new Error("Runtime proposal tool output does not match the proposal tenant.");
  }
  if (args.output.session_id !== args.session.session_id || args.output.output_id !== args.proposal.output_id) {
    throw new Error("Runtime proposal output is not bound to the recorded tool session.");
  }
  if (args.session.status !== "proposal_pending") {
    throw new Error(`Runtime proposal review requires a proposal-pending tool session; current status is ${args.session.status}.`);
  }
}

function buildReviewLineage(args: {
  action: ManagedObjectRuntimeProposalReviewAction;
  note: string | null;
  object: ManagedObjectRow;
  output: ToolOutputRow;
  proposal: RuntimeProposalRow;
  receiptId: string;
  reviewedAt: string;
  reviewerActorId: string;
  runtimeDecision: ManagedObjectRuntimeProposalReviewResult["runtimeDecision"];
  session: ToolSessionRow;
}) {
  return {
    action: args.action,
    grantId: args.session.grant_id,
    managedObjectId: args.object.managed_object_id,
    originalReceiptId: args.proposal.receipt_id,
    outputId: args.output.output_id,
    outputKind: args.output.output_kind,
    policyDecision: args.proposal.policy_decision_json,
    proposalId: args.proposal.proposal_id,
    proposalKind: args.proposal.proposal_kind,
    receiptId: args.receiptId,
    requestedAction: args.proposal.requested_action,
    reviewNote: args.note,
    reviewedAt: args.reviewedAt,
    reviewerActorId: args.reviewerActorId,
    runtimeDecision: args.runtimeDecision,
    selectedContextPacketIds: args.session.selected_context_packet_ids_json,
    sessionId: args.session.session_id,
    targetState: args.proposal.target_state,
    toolActorId: args.session.actor_id,
    toolId: args.session.tool_id,
  };
}

function parseRuntimeProposal(value: unknown): RuntimeProposalRow | null {
  const record = readRecord(value);
  const proposalId = readString(record.proposal_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const managedObjectId = readString(record.managed_object_id);
  const sessionId = readString(record.session_id);
  const outputId = readString(record.output_id);
  const proposalKind = readProposalKind(record.proposal_kind);
  const requestedAction = readString(record.requested_action);
  const targetState = readString(record.target_state) as ManagedObjectState | null;
  const status = readRuntimeProposalStatus(record.status);
  const receiptId = readString(record.receipt_id);
  if (!proposalId || !tenantId || !tenantUuid || !managedObjectId || !sessionId || !outputId || !proposalKind || !requestedAction || !targetState || !status || !receiptId) {
    return null;
  }
  return {
    proposal_id: proposalId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    managed_object_id: managedObjectId,
    session_id: sessionId,
    output_id: outputId,
    proposal_kind: proposalKind,
    requested_action: requestedAction,
    target_state: targetState,
    status,
    review_required: record.review_required === true,
    policy_decision_json: readRecord(record.policy_decision_json),
    lineage_json: readRecord(record.lineage_json),
    receipt_id: receiptId,
    created_at: readString(record.created_at),
    reviewed_at: readString(record.reviewed_at),
    reviewed_by: readString(record.reviewed_by),
  };
}

function parseManagedObjectRow(value: unknown): ManagedObjectRow | null {
  const record = readRecord(value);
  const managedObjectId = readString(record.managed_object_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const state = readString(record.current_state) as ManagedObjectState | null;
  if (!managedObjectId || !tenantId || !tenantUuid || !state) return null;
  return {
    managed_object_id: managedObjectId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    current_state: state,
    canonical_fields_json: readRecord(record.canonical_fields_json) as ManagedObjectFieldBag,
    source_refs_json: readStringArray(record.source_refs_json),
  };
}

function parseToolSessionRow(value: unknown): ToolSessionRow | null {
  const record = readRecord(value);
  const sessionId = readString(record.session_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const actorId = readString(record.actor_id);
  const toolId = readString(record.tool_id);
  const grantId = readString(record.grant_id);
  const status = readToolSessionStatus(record.status);
  if (!sessionId || !tenantId || !tenantUuid || !actorId || !toolId || !grantId || !status) return null;
  return {
    session_id: sessionId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    actor_id: actorId,
    tool_id: toolId,
    grant_id: grantId,
    status,
    selected_context_packet_ids_json: readStringArray(record.selected_context_packet_ids_json),
    returned_output_ids_json: readStringArray(record.returned_output_ids_json),
    receipt_ids_json: readStringArray(record.receipt_ids_json),
  };
}

function parseToolOutputRow(value: unknown): ToolOutputRow | null {
  const record = readRecord(value);
  const outputId = readString(record.output_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const sessionId = readString(record.session_id);
  const actorId = readString(record.actor_id);
  const toolId = readString(record.tool_id);
  const outputKind = readOutputKind(record.output_kind);
  const inputHash = readString(record.input_hash);
  const outputHash = readString(record.output_hash);
  if (!outputId || !tenantId || !tenantUuid || !sessionId || !actorId || !toolId || !outputKind || !inputHash || !outputHash) return null;
  return {
    output_id: outputId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    session_id: sessionId,
    actor_id: actorId,
    tool_id: toolId,
    output_kind: outputKind,
    output_json: readRecord(record.output_json),
    source_refs_json: readStringArray(record.source_refs_json),
    input_hash: inputHash,
    output_hash: outputHash,
    receipt_id: readString(record.receipt_id),
    received_at: readString(record.received_at),
  };
}

function readRuntimeProposalStatus(value: unknown): RuntimeProposalStatus | null {
  const status = readString(value);
  return status === "pending_review" || status === "approved" || status === "rejected" || status === "superseded"
    ? status
    : null;
}

function readProposalKind(value: unknown): RuntimeProposalRow["proposal_kind"] | null {
  const kind = readString(value);
  return kind === "runtime_action" || kind === "deliverable_request" || kind === "source_attachment" ? kind : null;
}

function readOutputKind(value: unknown): ToolOutputRow["output_kind"] | null {
  const kind = readString(value);
  return kind === "proposal" || kind === "deliverable_request" || kind === "source_attachment" ? kind : null;
}

function readToolSessionStatus(value: unknown): ToolSessionRow["status"] | null {
  const status = readString(value);
  return status === "running" || status === "output_received" || status === "proposal_pending" || status === "ended" || status === "failed"
    ? status
    : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

function readError(error: unknown, fallback: string) {
  const message = readString(readRecord(error).message);
  return message ?? fallback;
}
