import { createHash } from "node:crypto";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type {
  AcceleratorRuntimeProposalExecutionKind,
  AcceleratorRuntimeProposalExecutionTemporalInput,
} from "./runtime-proposal-execution-contracts";

type RuntimeProposalExecutionDb = {
  from: (table: string) => any;
  rpc: (fn: string, args: Record<string, unknown>) => any;
};

type RuntimeProposalRow = {
  proposal_id: string;
  tenant_id: string;
  tenant_uuid: string;
  managed_object_id: string;
  session_id: string;
  output_id: string;
  proposal_kind: "runtime_action" | "deliverable_request" | "source_attachment";
  requested_action: string;
  target_state: string;
  status: "pending_review" | "approved" | "rejected" | "superseded";
  lineage_json: Record<string, unknown>;
  receipt_id: string;
};

type ManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string;
  tenant_uuid: string;
  member_id: string;
  cohort_id: string | null;
  current_state: string;
  source_refs_json: readonly string[];
};

type ToolSessionRow = {
  session_id: string;
  tenant_id: string;
  tenant_uuid: string;
  actor_id: string;
  tool_id: string;
  grant_id: string;
  scope_kind: "member" | "cohort" | "community";
  scope_id: string;
  status: "running" | "output_received" | "proposal_pending" | "ended" | "failed";
  selected_context_packet_ids_json: readonly string[];
  receipt_ids_json: readonly string[];
};

type ToolOutputRow = {
  output_id: string;
  tenant_id: string;
  tenant_uuid: string;
  session_id: string;
  output_kind: "proposal" | "deliverable_request" | "source_attachment";
  output_json: Record<string, unknown>;
  source_refs_json: readonly string[];
  input_hash: string;
  output_hash: string;
  receipt_id: string | null;
};

type ManagedObjectRunRow = {
  primitive_run_id: string;
  status: "recorded" | "completed" | "failed";
};

export type AcceleratorRuntimeProposalExecutionContext = {
  schema: "accelerator.temporal.runtime_proposal_execution_context";
  version: 1;
  input: AcceleratorRuntimeProposalExecutionTemporalInput;
  proposal: RuntimeProposalRow;
  managedObject: ManagedObjectRow;
  session: ToolSessionRow;
  output: ToolOutputRow;
  executionKind: AcceleratorRuntimeProposalExecutionKind;
  approvedReviewReceiptId: string;
  primitiveRunIds: readonly string[];
};

export type AcceleratorRuntimeProposalExecutionRecord = {
  schema: "accelerator.temporal.runtime_proposal_execution_record";
  version: 1;
  executionId: string;
  executionKind: AcceleratorRuntimeProposalExecutionKind;
  outputHash: string;
  receiptId: string;
  status: "emitted";
};

const RUNTIME_PROPOSAL_EXECUTION_DB_REQUIRED_ERROR = "Runtime proposal execution Temporal activity requires backend DB rows; no local direct-execution fallback is allowed.";

export function createAcceleratorRuntimeProposalExecutionTemporalActivities(args: {
  db?: RuntimeProposalExecutionDb | null;
  now?: () => string;
} = {}) {
  const db = args.db ?? getDemoAdminClient();
  const now = args.now ?? (() => new Date().toISOString());
  if (!db) return createFailClosedRuntimeProposalExecutionActivities();

  return {
    load_runtime_proposal_execution_context: (input: AcceleratorRuntimeProposalExecutionTemporalInput) => (
      loadRuntimeProposalExecutionContext({ db, input })
    ),
    emit_runtime_proposal_execution: (context: AcceleratorRuntimeProposalExecutionContext) => (
      emitRuntimeProposalExecution({ context, db, now })
    ),
  };
}

function createFailClosedRuntimeProposalExecutionActivities() {
  return {
    load_runtime_proposal_execution_context: failClosedActivity<
      [AcceleratorRuntimeProposalExecutionTemporalInput],
      AcceleratorRuntimeProposalExecutionContext
    >(),
    emit_runtime_proposal_execution: failClosedActivity<
      [AcceleratorRuntimeProposalExecutionContext],
      AcceleratorRuntimeProposalExecutionRecord
    >(),
  };
}

function failClosedActivity<Args extends unknown[], Result>(): (...args: Args) => Promise<Result> {
  return async () => {
    throw new Error(RUNTIME_PROPOSAL_EXECUTION_DB_REQUIRED_ERROR);
  };
}

async function loadRuntimeProposalExecutionContext(args: {
  db: RuntimeProposalExecutionDb;
  input: AcceleratorRuntimeProposalExecutionTemporalInput;
}): Promise<AcceleratorRuntimeProposalExecutionContext> {
  const proposal = await requireRuntimeProposal(args.db, args.input.tenantId, args.input.proposalId);
  if (proposal.status !== "approved") {
    throw new Error(`Runtime proposal ${args.input.proposalId} must be approved before execution; current status is ${proposal.status}.`);
  }
  const approvedReviewReceiptId = readString(readRecord(proposal.lineage_json.productionConsoleReview).receiptId);
  if (!approvedReviewReceiptId || readRecord(proposal.lineage_json.productionConsoleReview).runtimeDecision !== "approved") {
    throw new Error(`Runtime proposal ${args.input.proposalId} is missing an approved Production Console review receipt.`);
  }
  const executionKind = executionKindForProposal(proposal);
  const proposalPrimitiveRunIds = uniqueStrings(readStringArray(proposal.lineage_json.primitiveRunIds));
  if (executionKind === "deliverable" && proposalPrimitiveRunIds.length === 0) {
    throw new Error(`Runtime proposal ${args.input.proposalId} is missing proposal-bound primitive run lineage.`);
  }
  const [managedObject, session, output, runRows] = await Promise.all([
    requireManagedObjectRow(args.db, args.input.tenantId, proposal.managed_object_id),
    requireToolSessionRow(args.db, args.input.tenantId, proposal.session_id),
    requireToolOutputRow(args.db, args.input.tenantId, proposal.output_id),
    loadManagedObjectRuns(args.db, args.input.tenantId, proposal.managed_object_id, proposalPrimitiveRunIds),
  ]);
  assertRuntimeProposalExecutionLineage({ managedObject, output, proposal, session });
  const primitiveRunIds = orderAndValidatePrimitiveRunLineage({
    executionKind,
    requestedPrimitiveRunIds: proposalPrimitiveRunIds,
    runRows,
  });
  return {
    schema: "accelerator.temporal.runtime_proposal_execution_context",
    version: 1,
    input: args.input,
    proposal,
    managedObject,
    session,
    output,
    executionKind,
    approvedReviewReceiptId,
    primitiveRunIds,
  };
}

async function emitRuntimeProposalExecution(args: {
  context: AcceleratorRuntimeProposalExecutionContext;
  db: RuntimeProposalExecutionDb;
  now: () => string;
}): Promise<AcceleratorRuntimeProposalExecutionRecord> {
  const temporalWorkflowId = args.context.input.temporalWorkflowId ?? `runtime-proposal-execution:${args.context.proposal.proposal_id}`;
  const executionId = `runtime_execution_${runtimeSqlMd5(`${args.context.proposal.tenant_id}:${args.context.proposal.proposal_id}:${args.context.output.output_id}:${args.context.executionKind}`)}`;
  const emissionJson = buildEmissionJson(args.context, executionId, temporalWorkflowId);
  const inputHash = deriveRuntimeProposalInputHash(args.context);
  const outputHash = deriveRuntimeProposalOutputHash(args.context, executionId);
  const receiptId = deriveRuntimeProposalReceiptId(args.context, executionId, outputHash);
  const executedAt = args.now();
  const { error } = await args.db.rpc("execute_accelerator_managed_object_runtime_proposal", {
    p_emission_json: emissionJson,
    p_executed_at: executedAt,
    p_execution_id: executionId,
    p_execution_kind: args.context.executionKind,
    p_input_hash: inputHash,
    p_output_hash: outputHash,
    p_proposal_id: args.context.proposal.proposal_id,
    p_receipt_id: receiptId,
    p_temporal_workflow_id: temporalWorkflowId,
    p_tenant_id: args.context.proposal.tenant_id,
  });
  if (error) throw new Error(readError(error, "Failed to execute approved runtime proposal."));

  return {
    schema: "accelerator.temporal.runtime_proposal_execution_record",
    version: 1,
    executionId,
    executionKind: args.context.executionKind,
    outputHash,
    receiptId,
    status: "emitted",
  };
}

function buildEmissionJson(
  context: AcceleratorRuntimeProposalExecutionContext,
  executionId: string,
  temporalWorkflowId: string,
) {
  const deliverable = context.executionKind === "deliverable"
    ? buildDeliverableEmission(context, executionId)
    : null;
  return {
    schema: "coarray.runtime_proposal_emission",
    version: 1,
    approvedReviewReceiptId: context.approvedReviewReceiptId,
    executionId,
    executionKind: context.executionKind,
    managedObjectId: context.managedObject.managed_object_id,
    memberId: context.managedObject.member_id,
    output: context.output.output_json,
    outputId: context.output.output_id,
    proposalId: context.proposal.proposal_id,
    requestedAction: context.proposal.requested_action,
    sessionId: context.session.session_id,
    targetState: context.proposal.target_state,
    temporalWorkflowId,
    toolId: context.session.tool_id,
    ...(deliverable ? { deliverable } : {}),
  };
}

function buildDeliverableEmission(
  context: AcceleratorRuntimeProposalExecutionContext,
  executionId: string,
) {
  const deliverableId = `deliverable_${runtimeSqlMd5(`${context.proposal.tenant_id}:${context.proposal.proposal_id}:${executionId}`)}`;
  const versionId = `deliverable_version_${runtimeSqlMd5(`${deliverableId}:1`)}`;
  const reviewId = `deliverable_review_${runtimeSqlMd5(`${versionId}:${context.approvedReviewReceiptId}`)}`;
  const deliveryReceiptId = `deliverable_receipt_${runtimeSqlMd5(`${deliverableId}:${versionId}:${executionId}`)}`;
  const sourceRefs = uniqueStrings([
    ...context.managedObject.source_refs_json,
    ...context.output.source_refs_json,
    `tool_output:${context.output.output_id}`,
    ...(context.output.receipt_id ? [`managed_object_receipt:${context.output.receipt_id}`] : []),
  ]);
  const title = readString(context.output.output_json.title)
    ?? readString(context.output.output_json.summaryTitle)
    ?? `BFN founder/member profile deliverable for ${context.managedObject.member_id}`;
  const reviewerActorId = readString(readRecord(context.proposal.lineage_json.productionConsoleReview).reviewerActorId);
  if (!reviewerActorId) throw new Error("Deliverable execution requires an operator reviewer actor id.");
  if (sourceRefs.length === 0) throw new Error("Deliverable execution requires source refs.");
  if (context.primitiveRunIds.length === 0) throw new Error("Deliverable execution requires primitive run lineage.");

  return {
    artifactRef: `coarray://artifacts/${context.proposal.tenant_id}/deliverables/${deliverableId}/v1.json`,
    content: {
      memberId: context.managedObject.member_id,
      summaryDraft: readString(context.output.output_json.summaryDraft),
      title,
    },
    deliverableId,
    deliverableKind: "bfn_founder_member_profile_summary",
    deliveryReceiptId,
    deliveryTargetRef: "tenant_operations_console",
    primitiveRunIds: context.primitiveRunIds,
    reviewId,
    reviewNote: readString(readRecord(context.proposal.lineage_json.productionConsoleReview).reviewNote),
    reviewReceiptId: context.approvedReviewReceiptId,
    reviewerActorId,
    sourceRefs,
    title,
    versionId,
  };
}

function runtimeSqlMd5(value: string) {
  return createHash("md5").update(value).digest("hex");
}

function deriveRuntimeProposalInputHash(context: AcceleratorRuntimeProposalExecutionContext) {
  return `runtime_input_${runtimeSqlMd5([
    context.proposal.tenant_id,
    context.proposal.proposal_id,
    context.session.session_id,
    context.output.output_id,
    context.executionKind,
  ].join(":"))}`;
}

function deriveRuntimeProposalOutputHash(
  context: AcceleratorRuntimeProposalExecutionContext,
  executionId: string,
) {
  return `runtime_output_${runtimeSqlMd5([
    executionId,
    context.output.output_id,
    context.output.output_hash,
    context.approvedReviewReceiptId,
    context.executionKind,
  ].join(":"))}`;
}

function deriveRuntimeProposalReceiptId(
  context: AcceleratorRuntimeProposalExecutionContext,
  executionId: string,
  outputHash: string,
) {
  return `managed_object_receipt_${runtimeSqlMd5([
    executionId,
    outputHash,
    context.proposal.proposal_id,
    "emitted",
  ].join(":"))}`;
}

function executionKindForProposal(proposal: RuntimeProposalRow): AcceleratorRuntimeProposalExecutionKind {
  if (proposal.proposal_kind === "deliverable_request") return "deliverable";
  if (proposal.proposal_kind === "source_attachment") return "portal_update";
  const requestedKind = readString(readRecord(proposal.lineage_json.productionConsoleReview).executionKind);
  if (requestedKind === "deliverable" || requestedKind === "questionnaire" || requestedKind === "portal_update" || requestedKind === "writeback") {
    return requestedKind;
  }
  return "portal_update";
}

async function requireRuntimeProposal(
  db: RuntimeProposalExecutionDb,
  tenantId: string,
  proposalId: string,
): Promise<RuntimeProposalRow> {
  const { data, error } = await db
    .from("accelerator_managed_object_runtime_proposals")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("proposal_id", proposalId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load runtime proposal for execution."));
  const proposal = parseRuntimeProposal(data);
  if (!proposal) throw new Error(`Runtime proposal ${proposalId} was not found for execution.`);
  return proposal;
}

async function requireManagedObjectRow(
  db: RuntimeProposalExecutionDb,
  tenantId: string,
  managedObjectId: string,
): Promise<ManagedObjectRow> {
  const { data, error } = await db
    .from("accelerator_managed_objects")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("managed_object_id", managedObjectId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load managed object for runtime proposal execution."));
  const managedObject = parseManagedObjectRow(data);
  if (!managedObject) throw new Error(`Managed object ${managedObjectId} was not found for runtime proposal execution.`);
  return managedObject;
}

async function requireToolSessionRow(
  db: RuntimeProposalExecutionDb,
  tenantId: string,
  sessionId: string,
): Promise<ToolSessionRow> {
  const { data, error } = await db
    .from("accelerator_tool_sessions")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("session_id", sessionId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load tool session for runtime proposal execution."));
  const session = parseToolSessionRow(data);
  if (!session) throw new Error(`Tool session ${sessionId} was not found for runtime proposal execution.`);
  return session;
}

async function requireToolOutputRow(
  db: RuntimeProposalExecutionDb,
  tenantId: string,
  outputId: string,
): Promise<ToolOutputRow> {
  const { data, error } = await db
    .from("accelerator_tool_session_outputs")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("output_id", outputId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load tool output for runtime proposal execution."));
  const output = parseToolOutputRow(data);
  if (!output) throw new Error(`Tool output ${outputId} was not found for runtime proposal execution.`);
  return output;
}

async function loadManagedObjectRuns(
  db: RuntimeProposalExecutionDb,
  tenantId: string,
  managedObjectId: string,
  primitiveRunIds: readonly string[],
): Promise<ManagedObjectRunRow[]> {
  if (primitiveRunIds.length === 0) return [];
  const { data, error } = await db
    .from("accelerator_managed_object_runs")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("managed_object_id", managedObjectId)
    .in("primitive_run_id", primitiveRunIds);
  if (error) throw new Error(readError(error, "Failed to load managed-object runs for runtime proposal execution."));
  return Array.isArray(data) ? data.map(parseManagedObjectRunRow).filter((row): row is ManagedObjectRunRow => Boolean(row)) : [];
}

function orderAndValidatePrimitiveRunLineage(args: {
  executionKind: AcceleratorRuntimeProposalExecutionKind;
  requestedPrimitiveRunIds: readonly string[];
  runRows: readonly ManagedObjectRunRow[];
}) {
  if (args.executionKind !== "deliverable") return args.requestedPrimitiveRunIds;
  const rowsById = new Map(args.runRows.map((row) => [row.primitive_run_id, row]));
  return args.requestedPrimitiveRunIds.map((primitiveRunId) => {
    const row = rowsById.get(primitiveRunId);
    if (!row) throw new Error(`Deliverable execution primitive run ${primitiveRunId} was not found for the approved proposal.`);
    if (row.status !== "completed") {
      throw new Error(`Deliverable execution primitive run ${primitiveRunId} must be completed; current status is ${row.status}.`);
    }
    return primitiveRunId;
  });
}

function assertRuntimeProposalExecutionLineage(args: {
  managedObject: ManagedObjectRow;
  output: ToolOutputRow;
  proposal: RuntimeProposalRow;
  session: ToolSessionRow;
}) {
  if (args.session.status !== "output_received") {
    throw new Error(`Runtime proposal execution requires an output-received tool session; current status is ${args.session.status}.`);
  }
  if (args.output.session_id !== args.session.session_id || args.output.output_id !== args.proposal.output_id) {
    throw new Error("Runtime proposal execution output is not bound to the recorded tool session.");
  }
  if (
    args.managedObject.tenant_id !== args.proposal.tenant_id
    || args.session.tenant_id !== args.proposal.tenant_id
    || args.output.tenant_id !== args.proposal.tenant_id
    || args.managedObject.tenant_uuid !== args.proposal.tenant_uuid
    || args.session.tenant_uuid !== args.proposal.tenant_uuid
    || args.output.tenant_uuid !== args.proposal.tenant_uuid
  ) {
    throw new Error("Runtime proposal execution tenant lineage is inconsistent.");
  }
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
  const targetState = readString(record.target_state);
  const status = readProposalStatus(record.status);
  const receiptId = readString(record.receipt_id);
  if (!proposalId || !tenantId || !tenantUuid || !managedObjectId || !sessionId || !outputId || !proposalKind || !requestedAction || !targetState || !status || !receiptId) return null;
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
    lineage_json: readRecord(record.lineage_json),
    receipt_id: receiptId,
  };
}

function parseManagedObjectRow(value: unknown): ManagedObjectRow | null {
  const record = readRecord(value);
  const managedObjectId = readString(record.managed_object_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const memberId = readString(record.member_id);
  const state = readString(record.current_state);
  if (!managedObjectId || !tenantId || !tenantUuid || !memberId || !state) return null;
  return {
    managed_object_id: managedObjectId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    member_id: memberId,
    cohort_id: readString(record.cohort_id),
    current_state: state,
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
  const scopeKind = readScopeKind(record.scope_kind);
  const scopeId = readString(record.scope_id);
  const status = readSessionStatus(record.status);
  if (!sessionId || !tenantId || !tenantUuid || !actorId || !toolId || !grantId || !scopeKind || !scopeId || !status) return null;
  return {
    session_id: sessionId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    actor_id: actorId,
    tool_id: toolId,
    grant_id: grantId,
    scope_kind: scopeKind,
    scope_id: scopeId,
    status,
    selected_context_packet_ids_json: readStringArray(record.selected_context_packet_ids_json),
    receipt_ids_json: readStringArray(record.receipt_ids_json),
  };
}

function parseToolOutputRow(value: unknown): ToolOutputRow | null {
  const record = readRecord(value);
  const outputId = readString(record.output_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const sessionId = readString(record.session_id);
  const outputKind = readOutputKind(record.output_kind);
  const inputHash = readString(record.input_hash);
  const outputHash = readString(record.output_hash);
  if (!outputId || !tenantId || !tenantUuid || !sessionId || !outputKind || !inputHash || !outputHash) return null;
  return {
    output_id: outputId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    session_id: sessionId,
    output_kind: outputKind,
    output_json: readRecord(record.output_json),
    source_refs_json: readStringArray(record.source_refs_json),
    input_hash: inputHash,
    output_hash: outputHash,
    receipt_id: readString(record.receipt_id),
  };
}

function parseManagedObjectRunRow(value: unknown): ManagedObjectRunRow | null {
  const record = readRecord(value);
  const primitiveRunId = readString(record.primitive_run_id);
  const status = readRunStatus(record.status);
  if (!primitiveRunId || !status) return null;
  return {
    primitive_run_id: primitiveRunId,
    status,
  };
}

function readProposalKind(value: unknown): RuntimeProposalRow["proposal_kind"] | null {
  const kind = readString(value);
  return kind === "runtime_action" || kind === "deliverable_request" || kind === "source_attachment" ? kind : null;
}

function readProposalStatus(value: unknown): RuntimeProposalRow["status"] | null {
  const status = readString(value);
  return status === "pending_review" || status === "approved" || status === "rejected" || status === "superseded" ? status : null;
}

function readSessionStatus(value: unknown): ToolSessionRow["status"] | null {
  const status = readString(value);
  return status === "running" || status === "output_received" || status === "proposal_pending" || status === "ended" || status === "failed" ? status : null;
}

function readScopeKind(value: unknown): ToolSessionRow["scope_kind"] | null {
  const scopeKind = readString(value);
  return scopeKind === "member" || scopeKind === "cohort" || scopeKind === "community" ? scopeKind : null;
}

function readOutputKind(value: unknown): ToolOutputRow["output_kind"] | null {
  const kind = readString(value);
  return kind === "proposal" || kind === "deliverable_request" || kind === "source_attachment" ? kind : null;
}

function readRunStatus(value: unknown): ManagedObjectRunRow["status"] | null {
  const status = readString(value);
  return status === "recorded" || status === "completed" || status === "failed" ? status : null;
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

function uniqueStrings(values: readonly string[]) {
  return [...new Set(values.filter((value) => value.trim().length > 0))];
}

function readError(error: unknown, fallback: string) {
  return readString(readRecord(error).message) ?? fallback;
}
