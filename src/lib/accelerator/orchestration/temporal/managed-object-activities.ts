import type { SupabaseClient } from "@supabase/supabase-js";
import {
  assertManagedObjectTransitionAllowed,
  deriveManagedObjectActionDecision,
  evaluateManagedObjectState,
  requireManagedObjectArchetype,
  type ManagedObjectActionDecision,
  type ManagedObjectFieldBag,
  type ManagedObjectState,
} from "@/lib/accelerator/managed-objects";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { AcceleratorManagedObjectLifecycleTemporalInput } from "./managed-object-contracts";

type ManagedObjectDb = Pick<SupabaseClient, "from">;
type ManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string;
  tenant_uuid: string;
  archetype_id: string;
  current_state: ManagedObjectState;
  canonical_fields_json: ManagedObjectFieldBag;
  source_refs_json: readonly string[];
};

export type AcceleratorManagedObjectRuntimeContext = {
  schema: "accelerator.temporal.managed_object_runtime_context";
  version: 1;
  input: AcceleratorManagedObjectLifecycleTemporalInput;
  row: ManagedObjectRow;
  currentState: ManagedObjectState;
  fields: ManagedObjectFieldBag;
  sourceRefs: readonly string[];
  readyForCurrentState: boolean;
};

export type AcceleratorManagedObjectActionClaim = {
  claimId: string;
  tenantId: string;
  managedObjectId: string;
  action: string;
  fromState: ManagedObjectState;
  toState: ManagedObjectState;
  claimedAt: string;
};

export type AcceleratorManagedObjectRunRecord = {
  runId: string;
  primitiveRunId: string;
  outputHash: string;
  recordedAt: string;
};

export type AcceleratorManagedObjectTransitionRecord = {
  transitionId: string;
  fromState: ManagedObjectState;
  toState: ManagedObjectState;
  action: string;
  occurredAt: string;
};

export type AcceleratorManagedObjectReceiptRecord = {
  receiptId: string;
  inputHash: string;
  outputHash: string;
  runtimeDecision: string;
  createdAt: string;
};

export type AcceleratorManagedObjectRunCompletionRecord = {
  runId: string;
  receiptId: string;
  status: "completed";
  completedAt: string;
};

export type AcceleratorManagedObjectRunFailureRecord = {
  runId: string;
  status: "failed";
  failedAt: string;
};

const MANAGED_OBJECT_DB_REQUIRED_ERROR = "Managed-object Temporal activity requires backend DB rows; no local direct-execution fallback is allowed.";

export function createAcceleratorManagedObjectTemporalActivities(args: {
  db?: ManagedObjectDb | null;
  now?: () => string;
} = {}) {
  const db = args.db ?? getDemoAdminClient();
  const now = args.now ?? (() => new Date().toISOString());
  if (!db) return createFailClosedManagedObjectTemporalActivities();

  return {
    load_managed_object_runtime_context: (input: AcceleratorManagedObjectLifecycleTemporalInput) => (
      loadManagedObjectRuntimeContext({ db, input })
    ),
    derive_managed_object_action_decision: async (context: AcceleratorManagedObjectRuntimeContext) => (
      deriveManagedObjectDecision(context)
    ),
    claim_managed_object_action: (
      context: AcceleratorManagedObjectRuntimeContext,
      decision: ManagedObjectActionDecision,
    ) => Promise.resolve(claimManagedObjectAction({ context, decision, now })),
    record_managed_object_run: (
      context: AcceleratorManagedObjectRuntimeContext,
      claim: AcceleratorManagedObjectActionClaim,
    ) => recordManagedObjectRun({ context, claim, db, now }),
    advance_managed_object_state: (
      context: AcceleratorManagedObjectRuntimeContext,
      claim: AcceleratorManagedObjectActionClaim,
      run: AcceleratorManagedObjectRunRecord,
    ) => advanceManagedObjectState({ claim, context, db, now, run }),
    record_managed_object_receipt: (
      context: AcceleratorManagedObjectRuntimeContext,
      claim: AcceleratorManagedObjectActionClaim,
      run: AcceleratorManagedObjectRunRecord,
      transition: AcceleratorManagedObjectTransitionRecord,
    ) => recordManagedObjectReceipt({ claim, context, db, now, run, transition }),
    complete_managed_object_run: (
      context: AcceleratorManagedObjectRuntimeContext,
      run: AcceleratorManagedObjectRunRecord,
      receipt: AcceleratorManagedObjectReceiptRecord,
    ) => completeManagedObjectRun({ context, db, now, receipt, run }),
    fail_managed_object_run: (
      context: AcceleratorManagedObjectRuntimeContext,
      run: AcceleratorManagedObjectRunRecord,
      errorMessage: string,
    ) => failManagedObjectRun({ context, db, errorMessage, now, run }),
  };
}

function createFailClosedManagedObjectTemporalActivities() {
  return {
    load_managed_object_runtime_context: failClosedActivity<
      [AcceleratorManagedObjectLifecycleTemporalInput],
      AcceleratorManagedObjectRuntimeContext
    >(),
    derive_managed_object_action_decision: failClosedActivity<
      [AcceleratorManagedObjectRuntimeContext],
      ManagedObjectActionDecision
    >(),
    claim_managed_object_action: failClosedActivity<
      [AcceleratorManagedObjectRuntimeContext, ManagedObjectActionDecision],
      AcceleratorManagedObjectActionClaim
    >(),
    record_managed_object_run: failClosedActivity<
      [AcceleratorManagedObjectRuntimeContext, AcceleratorManagedObjectActionClaim],
      AcceleratorManagedObjectRunRecord
    >(),
    advance_managed_object_state: failClosedActivity<
      [AcceleratorManagedObjectRuntimeContext, AcceleratorManagedObjectActionClaim, AcceleratorManagedObjectRunRecord],
      AcceleratorManagedObjectTransitionRecord
    >(),
    record_managed_object_receipt: failClosedActivity<
      [
        AcceleratorManagedObjectRuntimeContext,
        AcceleratorManagedObjectActionClaim,
        AcceleratorManagedObjectRunRecord,
        AcceleratorManagedObjectTransitionRecord,
      ],
      AcceleratorManagedObjectReceiptRecord
    >(),
    complete_managed_object_run: failClosedActivity<
      [AcceleratorManagedObjectRuntimeContext, AcceleratorManagedObjectRunRecord, AcceleratorManagedObjectReceiptRecord],
      AcceleratorManagedObjectRunCompletionRecord
    >(),
    fail_managed_object_run: failClosedActivity<
      [AcceleratorManagedObjectRuntimeContext, AcceleratorManagedObjectRunRecord, string],
      AcceleratorManagedObjectRunFailureRecord
    >(),
  };
}

function failClosedActivity<Args extends unknown[], Result>(): (...args: Args) => Promise<Result> {
  return async () => {
    throw new Error(MANAGED_OBJECT_DB_REQUIRED_ERROR);
  };
}

async function loadManagedObjectRuntimeContext(args: {
  db: ManagedObjectDb;
  input: AcceleratorManagedObjectLifecycleTemporalInput;
}): Promise<AcceleratorManagedObjectRuntimeContext> {
  const { data, error } = await args.db
    .from("accelerator_managed_objects")
    .select("*")
    .eq("tenant_id", args.input.tenantId)
    .eq("managed_object_id", args.input.managedObjectId)
    .maybeSingle();
  if (error) throw new Error(readError(error, "Failed to load managed object."));
  const row = parseManagedObjectRow(data);
  if (!row) throw new Error(`Managed object ${args.input.managedObjectId} was not found.`);
  if (row.archetype_id !== args.input.archetypeId) {
    throw new Error(`Managed object ${row.managed_object_id} belongs to archetype ${row.archetype_id}, not ${args.input.archetypeId}.`);
  }
  const archetype = requireManagedObjectArchetype(row.archetype_id);
  const evaluation = evaluateManagedObjectState({
    archetype,
    fields: row.canonical_fields_json,
    state: row.current_state,
  });
  return {
    schema: "accelerator.temporal.managed_object_runtime_context",
    version: 1,
    input: args.input,
    row,
    currentState: row.current_state,
    fields: row.canonical_fields_json,
    sourceRefs: row.source_refs_json,
    readyForCurrentState: evaluation.readyForCurrentState,
  };
}

function deriveManagedObjectDecision(context: AcceleratorManagedObjectRuntimeContext) {
  const archetype = requireManagedObjectArchetype(context.row.archetype_id);
  return deriveManagedObjectActionDecision({
    archetype,
    action: context.input.requestedAction,
    fields: context.fields,
    state: context.currentState,
  });
}

function claimManagedObjectAction(args: {
  context: AcceleratorManagedObjectRuntimeContext;
  decision: ManagedObjectActionDecision;
  now: () => string;
}): AcceleratorManagedObjectActionClaim {
  if (!args.decision.allowed) {
    throw new Error(`Managed object action ${args.context.input.requestedAction} is blocked: ${args.decision.reason}.`);
  }
  const archetype = requireManagedObjectArchetype(args.context.row.archetype_id);
  assertManagedObjectTransitionAllowed({
    archetype,
    from: args.context.currentState,
    to: args.context.input.targetState,
  });
  return {
    claimId: `managed_object_claim_${hashAcceleratorPrimitiveValue({
      input: args.context.input,
      state: args.context.currentState,
    }).slice(0, 32)}`,
    tenantId: args.context.input.tenantId,
    managedObjectId: args.context.input.managedObjectId,
    action: args.context.input.requestedAction,
    fromState: args.context.currentState,
    toState: args.context.input.targetState,
    claimedAt: args.now(),
  };
}

async function recordManagedObjectRun(args: {
  context: AcceleratorManagedObjectRuntimeContext;
  claim: AcceleratorManagedObjectActionClaim;
  db: ManagedObjectDb;
  now: () => string;
}): Promise<AcceleratorManagedObjectRunRecord> {
  const outputHash = hashAcceleratorPrimitiveValue({
    claim: args.claim,
    sourceRefs: args.context.sourceRefs,
    inputHash: args.context.input.inputHash,
  });
  const run = {
    runId: `managed_object_run_${outputHash.slice(0, 32)}`,
    primitiveRunId: `managed_object_primitive_${outputHash.slice(0, 32)}`,
    outputHash,
    recordedAt: args.now(),
  };
  const response = await args.db.from("accelerator_managed_object_runs").upsert({
    run_id: run.runId,
    tenant_id: args.claim.tenantId,
    tenant_uuid: args.context.row.tenant_uuid,
    managed_object_id: args.claim.managedObjectId,
    temporal_workflow_id: args.context.input.temporalWorkflowId ?? null,
    action: args.claim.action,
    from_state: args.claim.fromState,
    target_state: args.claim.toState,
    primitive_run_id: run.primitiveRunId,
    input_hash: args.context.input.inputHash,
    output_hash: run.outputHash,
    status: "recorded",
    recorded_at: run.recordedAt,
  });
  if (response.error) throw new Error(readError(response.error, "Failed to record managed object run."));
  await recordManagedObjectActivity({
    activityName: "record_managed_object_run",
    context: args.context,
    db: args.db,
    outputHash: run.outputHash,
    runId: run.runId,
    status: "succeeded",
    occurredAt: run.recordedAt,
  });
  return run;
}

async function advanceManagedObjectState(args: {
  claim: AcceleratorManagedObjectActionClaim;
  context: AcceleratorManagedObjectRuntimeContext;
  db: ManagedObjectDb;
  now: () => string;
  run: AcceleratorManagedObjectRunRecord;
}): Promise<AcceleratorManagedObjectTransitionRecord> {
  const occurredAt = args.now();
  const transitionId = `managed_object_transition_${hashAcceleratorPrimitiveValue({
    claim: args.claim,
    run: args.run,
  }).slice(0, 32)}`;
  const nextFields = {
    ...args.context.fields,
    ...requiredRuntimeFieldsForTargetState(args.claim.toState, args.context.input.temporalWorkflowId ?? null, args.run.primitiveRunId),
  };
  const update = await args.db
    .from("accelerator_managed_objects")
    .update({
      current_state: args.claim.toState,
      canonical_fields_json: nextFields,
      updated_at: occurredAt,
    })
    .eq("tenant_id", args.claim.tenantId)
    .eq("managed_object_id", args.claim.managedObjectId)
    .select("managed_object_id");
  assertUpdatedRows(update, "Failed to update managed object state.");
  const insert = await args.db.from("accelerator_managed_object_state_transitions").upsert({
    transition_id: transitionId,
    tenant_id: args.claim.tenantId,
    tenant_uuid: args.context.row.tenant_uuid,
    managed_object_id: args.claim.managedObjectId,
    from_state: args.claim.fromState,
    to_state: args.claim.toState,
    action: args.claim.action,
    source_ref: args.context.sourceRefs[0] ?? null,
    temporal_workflow_id: args.context.input.temporalWorkflowId ?? null,
    primitive_run_id: args.run.primitiveRunId,
    policy_decision_json: { decision: "allowed" },
    occurred_at: occurredAt,
  });
  if (insert.error) throw new Error(readError(insert.error, "Failed to record managed object transition."));
  await recordManagedObjectActivity({
    activityName: "advance_managed_object_state",
    context: args.context,
    db: args.db,
    outputHash: hashAcceleratorPrimitiveValue({ transitionId, nextFields }),
    runId: args.run.runId,
    status: "succeeded",
    occurredAt,
  });
  return {
    transitionId,
    fromState: args.claim.fromState,
    toState: args.claim.toState,
    action: args.claim.action,
    occurredAt,
  };
}

async function recordManagedObjectReceipt(args: {
  claim: AcceleratorManagedObjectActionClaim;
  context: AcceleratorManagedObjectRuntimeContext;
  db: ManagedObjectDb;
  now: () => string;
  run: AcceleratorManagedObjectRunRecord;
  transition: AcceleratorManagedObjectTransitionRecord;
}): Promise<AcceleratorManagedObjectReceiptRecord> {
  const inputHash = hashAcceleratorPrimitiveValue(args.context.input);
  const outputHash = hashAcceleratorPrimitiveValue({
    run: args.run,
    transition: args.transition,
  });
  const receiptId = `managed_object_receipt_${outputHash.slice(0, 32)}`;
  const createdAt = args.now();
  const response = await args.db.from("accelerator_managed_object_receipts").upsert({
    receipt_id: receiptId,
    tenant_id: args.claim.tenantId,
    tenant_uuid: args.context.row.tenant_uuid,
    managed_object_id: args.claim.managedObjectId,
    receipt_kind: "managed_object_state_transition",
    input_hash: inputHash,
    output_hash: outputHash,
    source_refs_json: args.context.sourceRefs,
    lineage_json: {
      claimId: args.claim.claimId,
      runId: args.run.runId,
      transitionId: args.transition.transitionId,
    },
    runtime_decision: "allowed",
    created_at: createdAt,
  });
  if (response.error) throw new Error(readError(response.error, "Failed to record managed object receipt."));
  await recordManagedObjectActivity({
    activityName: "record_managed_object_receipt",
    context: args.context,
    db: args.db,
    outputHash,
    runId: args.run.runId,
    status: "succeeded",
    occurredAt: createdAt,
  });
  return {
    receiptId,
    inputHash,
    outputHash,
    runtimeDecision: "allowed",
    createdAt,
  };
}

async function completeManagedObjectRun(args: {
  context: AcceleratorManagedObjectRuntimeContext;
  db: ManagedObjectDb;
  now: () => string;
  receipt: AcceleratorManagedObjectReceiptRecord;
  run: AcceleratorManagedObjectRunRecord;
}): Promise<AcceleratorManagedObjectRunCompletionRecord> {
  const completedAt = args.now();
  const response = await args.db
    .from("accelerator_managed_object_runs")
    .update({
      status: "completed",
      completed_at: completedAt,
    })
    .eq("tenant_id", args.context.input.tenantId)
    .eq("tenant_uuid", args.context.row.tenant_uuid)
    .eq("run_id", args.run.runId)
    .select("run_id");
  assertUpdatedRows(response, "Failed to complete managed object run.");
  await recordManagedObjectActivity({
    activityName: "complete_managed_object_run",
    context: args.context,
    db: args.db,
    outputHash: hashAcceleratorPrimitiveValue({
      receiptId: args.receipt.receiptId,
      runId: args.run.runId,
      status: "completed",
    }),
    runId: args.run.runId,
    status: "succeeded",
    occurredAt: completedAt,
  });
  return {
    runId: args.run.runId,
    receiptId: args.receipt.receiptId,
    status: "completed",
    completedAt,
  };
}

async function failManagedObjectRun(args: {
  context: AcceleratorManagedObjectRuntimeContext;
  db: ManagedObjectDb;
  errorMessage: string;
  now: () => string;
  run: AcceleratorManagedObjectRunRecord;
}): Promise<AcceleratorManagedObjectRunFailureRecord> {
  const failedAt = args.now();
  const outputHash = hashAcceleratorPrimitiveValue({
    errorMessage: args.errorMessage,
    runId: args.run.runId,
    status: "failed",
  });
  const response = await args.db
    .from("accelerator_managed_object_runs")
    .update({
      status: "failed",
      failed_at: failedAt,
      failure_json: { errorMessage: args.errorMessage },
    })
    .eq("tenant_id", args.context.input.tenantId)
    .eq("tenant_uuid", args.context.row.tenant_uuid)
    .eq("run_id", args.run.runId)
    .select("run_id");
  assertUpdatedRows(response, "Failed to fail managed object run.");
  await recordManagedObjectActivity({
    activityName: "fail_managed_object_run",
    context: args.context,
    db: args.db,
    outputHash,
    runId: args.run.runId,
    status: "failed",
    occurredAt: failedAt,
  });
  return {
    runId: args.run.runId,
    status: "failed",
    failedAt,
  };
}

async function recordManagedObjectActivity(args: {
  activityName: string;
  context: AcceleratorManagedObjectRuntimeContext;
  db: ManagedObjectDb;
  outputHash: string;
  runId: string;
  status: "succeeded" | "failed";
  occurredAt: string;
}) {
  const activityId = `managed_object_activity_${hashAcceleratorPrimitiveValue({
    activityName: args.activityName,
    runId: args.runId,
    outputHash: args.outputHash,
  }).slice(0, 32)}`;
  const response = await args.db.from("accelerator_managed_object_activity_records").upsert({
    activity_id: activityId,
    run_id: args.runId,
    tenant_id: args.context.input.tenantId,
    tenant_uuid: args.context.row.tenant_uuid,
    managed_object_id: args.context.input.managedObjectId,
    activity_name: args.activityName,
    temporal_workflow_id: args.context.input.temporalWorkflowId ?? null,
    input_hash: args.context.input.inputHash,
    output_hash: args.outputHash,
    status: args.status,
    occurred_at: args.occurredAt,
  });
  if (response.error) throw new Error(readError(response.error, "Failed to record managed object activity."));
}

function requiredRuntimeFieldsForTargetState(
  state: ManagedObjectState,
  temporalWorkflowId: string | null,
  primitiveRunId: string,
) {
  if (state !== "enrichment_running") return {};
  return {
    active_temporal_workflow_id: temporalWorkflowId,
    primitive_runs: [primitiveRunId],
  };
}

function parseManagedObjectRow(value: unknown): ManagedObjectRow | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const managedObjectId = readString(record.managed_object_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const archetypeId = readString(record.archetype_id);
  const currentState = readString(record.current_state) as ManagedObjectState | null;
  if (!managedObjectId || !tenantId || !tenantUuid || !archetypeId || !currentState) return null;
  return {
    managed_object_id: managedObjectId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    archetype_id: archetypeId,
    current_state: currentState,
    canonical_fields_json: readRecord(record.canonical_fields_json) as ManagedObjectFieldBag,
    source_refs_json: readStringArray(record.source_refs_json),
  };
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readError(value: unknown, defaultMessage: string) {
  return value && typeof value === "object" && "message" in value && typeof value.message === "string"
    ? value.message
    : defaultMessage;
}

function assertUpdatedRows(response: {
  data?: unknown;
  error?: unknown;
}, defaultMessage: string) {
  if (response.error) throw new Error(readError(response.error, defaultMessage));
  if (Array.isArray(response.data) && response.data.length === 0) {
    throw new Error(`${defaultMessage} No rows matched the tenant-scoped runtime identity.`);
  }
}
