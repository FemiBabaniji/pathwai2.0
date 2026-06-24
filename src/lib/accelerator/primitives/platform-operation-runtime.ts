import type { SupabaseClient } from "@supabase/supabase-js";
import {
  type AcceleratorPrimitiveHandlerContext,
  type AcceleratorPrimitiveRuntime,
} from "./runtime";
import { parseAcceleratorPrimitiveSchema } from "./schemas";
import { hashAcceleratorPrimitiveValue } from "./stable-hash";

export const ACCELERATOR_CALLABLE_PLATFORM_OPERATION_PRIMITIVE_IDS = [
  "accelerator.external.bind_object",
  "accelerator.review.open",
  "accelerator.review.decide",
  "accelerator.automation.rule_bind",
] as const;

export type AcceleratorCallablePlatformOperationPrimitiveId =
  typeof ACCELERATOR_CALLABLE_PLATFORM_OPERATION_PRIMITIVE_IDS[number];

export type AcceleratorPlatformOperationReceipt = {
  schema: "accelerator.platform_operation_receipt";
  version: 1;
  receiptId: string;
  primitiveId: AcceleratorCallablePlatformOperationPrimitiveId;
  runId: string;
  tenantId: string;
  portalId: string | null;
  actorId: string | null;
  recordedAt: string;
  inputHash: string;
  output: Record<string, unknown>;
};

export type AcceleratorPlatformOperationStore = {
  durability: "durable" | "ephemeral";
  recordExternalObjectBinding: (args: PlatformOperationStoreArgs) => Promise<Record<string, unknown>> | Record<string, unknown>;
  openReviewItem: (args: PlatformOperationStoreArgs) => Promise<Record<string, unknown>> | Record<string, unknown>;
  decideReviewItem: (args: PlatformOperationStoreArgs) => Promise<Record<string, unknown>> | Record<string, unknown>;
  bindAutomationRule: (args: PlatformOperationStoreArgs) => Promise<Record<string, unknown>> | Record<string, unknown>;
  recordPlatformOperationReceipt: (receipt: AcceleratorPlatformOperationReceipt) => Promise<void> | void;
  listPlatformOperationReceipts: (scope?: {
    tenantId?: string | null;
    portalId?: string | null;
    primitiveId?: string | null;
  }) => Promise<readonly AcceleratorPlatformOperationReceipt[]> | readonly AcceleratorPlatformOperationReceipt[];
};

type PlatformOperationInput = Record<string, unknown> & {
  tenantId?: string;
  portalId?: string | null;
  ruleId?: string | null;
};
type PlatformOperationStoreArgs = {
  primitiveId: AcceleratorCallablePlatformOperationPrimitiveId;
  input: PlatformOperationInput;
  context: AcceleratorPrimitiveHandlerContext;
  scope: ReturnType<typeof buildPlatformOperationScope>;
  now: string;
};

export function createInMemoryAcceleratorPlatformOperationStore(): AcceleratorPlatformOperationStore {
  const receipts: AcceleratorPlatformOperationReceipt[] = [];
  const externalBindings = new Map<string, Record<string, unknown>>();
  const reviewItems = new Map<string, Record<string, unknown>>();
  const reviewDecisions = new Map<string, Record<string, unknown>>();
  const automationRules = new Map<string, Record<string, unknown>>();

  return {
    durability: "ephemeral",
    recordExternalObjectBinding: (args) => {
      const output = buildExternalObjectBindingOutput(args);
      externalBindings.set(String(output.bindingId), { input: args.input, output });
      return output;
    },
    openReviewItem: (args) => {
      const output = buildReviewOpenOutput(args);
      reviewItems.set(String(output.reviewItemId), { input: args.input, output });
      return output;
    },
    decideReviewItem: (args) => {
      if (!reviewItems.has(String(args.input.reviewItemId))) {
        throw new Error(`Review item ${String(args.input.reviewItemId)} is not open in the platform operation store.`);
      }
      const output = buildReviewDecisionOutput(args);
      reviewDecisions.set(String(output.decisionId), { input: args.input, output });
      return output;
    },
    bindAutomationRule: (args) => {
      const output = buildAutomationRuleBindOutput(args);
      automationRules.set(String(output.ruleId), { input: args.input, output });
      return output;
    },
    recordPlatformOperationReceipt: (receipt) => {
      receipts.push(receipt);
    },
    listPlatformOperationReceipts: (scope = {}) => receipts.filter((receipt) => (
      (!scope.tenantId || receipt.tenantId === scope.tenantId)
      && (scope.portalId === undefined || scope.portalId === null || receipt.portalId === scope.portalId)
      && (!scope.primitiveId || receipt.primitiveId === scope.primitiveId)
    )),
  };
}

export function createSupabaseAcceleratorPlatformOperationStore(db: SupabaseClient): AcceleratorPlatformOperationStore {
  return {
    durability: "durable",
    recordExternalObjectBinding: (args) => recordSupabaseExternalObjectBinding(db, args),
    openReviewItem: (args) => openSupabaseReviewItem(db, args),
    decideReviewItem: (args) => decideSupabaseReviewItem(db, args),
    bindAutomationRule: (args) => bindSupabaseAutomationRule(db, args),
    recordPlatformOperationReceipt: (receipt) => recordSupabasePlatformOperationReceipt(db, receipt),
    listPlatformOperationReceipts: (scope = {}) => listSupabasePlatformOperationReceipts(db, scope),
  };
}

export function registerAcceleratorPlatformOperationPrimitiveHandlers(
  runtime: AcceleratorPrimitiveRuntime,
  args: { store: AcceleratorPlatformOperationStore; allowEphemeralForTests?: boolean },
) {
  if (args.store.durability !== "durable" && !args.allowEphemeralForTests) {
    throw new Error("Platform operation primitive handlers require a durable store outside explicit test harnesses.");
  }
  for (const primitiveId of ACCELERATOR_CALLABLE_PLATFORM_OPERATION_PRIMITIVE_IDS) {
    runtime.register(primitiveId, (input, context) => executeAcceleratorPlatformOperationPrimitive({
      input,
      context,
      store: args.store,
    }));
  }
}

export async function executeAcceleratorPlatformOperationPrimitive(args: {
  input: unknown;
  context: AcceleratorPrimitiveHandlerContext;
  store: AcceleratorPlatformOperationStore;
}) {
  const primitiveId = assertCallablePlatformPrimitiveId(args.context.contract.primitiveId);
  const input = parseAcceleratorPrimitiveSchema(args.context.contract.lifecycle.inputSchema, args.input) as PlatformOperationInput;
  const storeArgs = {
    primitiveId,
    input,
    context: args.context,
    scope: buildPlatformOperationScope(args.context),
    now: new Date().toISOString(),
  };
  const output = parseAcceleratorPrimitiveSchema(
    args.context.contract.lifecycle.outputSchema,
    await executeStoreOperation(args.store, storeArgs),
  ) as Record<string, unknown>;
  await args.store.recordPlatformOperationReceipt(buildPlatformOperationReceipt({
    primitiveId,
    output,
    context: args.context,
  }));
  return output;
}

function executeStoreOperation(store: AcceleratorPlatformOperationStore, args: PlatformOperationStoreArgs) {
  switch (args.primitiveId) {
    case "accelerator.external.bind_object":
      return store.recordExternalObjectBinding(args);
    case "accelerator.review.open":
      return store.openReviewItem(args);
    case "accelerator.review.decide":
      return store.decideReviewItem(args);
    case "accelerator.automation.rule_bind":
      return store.bindAutomationRule(args);
  }
}

function buildExternalObjectBindingOutput(args: PlatformOperationStoreArgs) {
  return {
    ...args.scope,
    bindingId: buildOperationId("external_binding", args.primitiveId, args.context.runId, args.input),
    payloadRefId: buildOperationId("source_payload", args.primitiveId, args.context.runId, args.input),
    status: "bound",
    boundAt: args.now,
  };
}

function buildReviewOpenOutput(args: PlatformOperationStoreArgs) {
  return {
    ...args.scope,
    reviewItemId: buildOperationId("review", args.primitiveId, args.context.runId, args.input),
    status: "open",
    openedAt: args.now,
  };
}

function buildReviewDecisionOutput(args: PlatformOperationStoreArgs) {
  const decision = readString(args.input.decision);
  return {
    ...args.scope,
    decisionId: buildOperationId("review_decision", args.primitiveId, args.context.runId, args.input),
    status: decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "changes_requested",
    decidedAt: args.now,
  };
}

function buildAutomationRuleBindOutput(args: PlatformOperationStoreArgs) {
  return {
    ...args.scope,
    ruleId: readString(args.input.ruleId) ?? buildOperationId("automation_rule", args.primitiveId, args.context.runId, args.input),
    status: "bound",
    boundAt: args.now,
  };
}

function buildPlatformOperationReceipt(args: {
  primitiveId: AcceleratorCallablePlatformOperationPrimitiveId;
  output: Record<string, unknown>;
  context: AcceleratorPrimitiveHandlerContext;
}): AcceleratorPlatformOperationReceipt {
  return {
    schema: "accelerator.platform_operation_receipt",
    version: 1,
    receiptId: buildOperationId("receipt", args.primitiveId, args.context.runId, args.output),
    primitiveId: args.primitiveId,
    runId: args.context.runId,
    tenantId: args.context.scope.tenantId,
    portalId: args.context.scope.portalId ?? null,
    actorId: args.context.actor.actorId,
    recordedAt: String(args.output.boundAt ?? args.output.openedAt ?? new Date().toISOString()),
    inputHash: args.context.inputHash,
    output: args.output,
  };
}

function assertCallablePlatformPrimitiveId(primitiveId: string): AcceleratorCallablePlatformOperationPrimitiveId {
  if (ACCELERATOR_CALLABLE_PLATFORM_OPERATION_PRIMITIVE_IDS.includes(primitiveId as never)) {
    return primitiveId as AcceleratorCallablePlatformOperationPrimitiveId;
  }
  throw new Error(`Primitive ${primitiveId} is not wired to a callable platform-operation store boundary.`);
}

function buildPlatformOperationScope(context: AcceleratorPrimitiveHandlerContext) {
  return {
    tenantId: context.scope.tenantId,
    portalId: context.scope.portalId ?? null,
    releaseId: context.release.releaseId,
  };
}

function buildOperationId(prefix: string, primitiveId: string, runId: string, input: unknown) {
  return `${prefix}_${hashAcceleratorPrimitiveValue({ primitiveId, runId, input }).slice(0, 24)}`;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

async function recordSupabaseExternalObjectBinding(db: SupabaseClient, args: PlatformOperationStoreArgs) {
  const output = buildExternalObjectBindingOutput(args);
  await writeSupabase(db.from("accelerator_external_object_binding_intents").upsert({
    binding_id: output.bindingId,
    tenant_id: args.context.scope.tenantId,
    portal_id: args.context.scope.portalId ?? null,
    run_id: args.context.runId,
    source_event_id: args.input.sourceEventId,
    object_id: args.input.objectId,
    object_class: args.input.objectClass,
    external_system_id: args.input.externalSystemId,
    external_object_id: args.input.externalObjectId,
    authority_rule_set_id: args.input.authorityRuleSetId,
    payload_json: args.input,
    status: output.status,
    bound_at: output.boundAt,
  }), "record external binding intent");
  return output;
}

async function openSupabaseReviewItem(db: SupabaseClient, args: PlatformOperationStoreArgs) {
  const output = buildReviewOpenOutput(args);
  await writeSupabase(db.from("accelerator_review_items").upsert({
    review_item_id: output.reviewItemId,
    tenant_id: args.context.scope.tenantId,
    portal_id: args.context.scope.portalId ?? null,
    run_id: args.context.runId,
    managed_object_id: args.input.managedObjectId,
    reason: args.input.reason,
    requested_by: args.input.requestedBy,
    evidence_refs_json: args.input.evidenceRefs,
    status: output.status,
    opened_at: output.openedAt,
  }), "open review item");
  return output;
}

async function decideSupabaseReviewItem(db: SupabaseClient, args: PlatformOperationStoreArgs) {
  const output = buildReviewDecisionOutput(args);
  await writeSupabase(db.from("accelerator_review_decisions").upsert({
    review_decision_id: output.decisionId,
    review_item_id: args.input.reviewItemId,
    tenant_id: args.context.scope.tenantId,
    portal_id: args.context.scope.portalId ?? null,
    run_id: args.context.runId,
    gate: "operator_approved_output",
    status: output.status,
    decision: args.input.decision,
    reviewer_id: args.input.reviewerId,
    notes: args.input.notes ?? null,
    approved_output_ref: args.input.approvedOutputRef ?? null,
    decided_at: output.decidedAt,
  }), "record review decision");
  await writeSupabase(db.from("accelerator_review_items")
    .update({ status: output.status })
    .eq("review_item_id", args.input.reviewItemId)
    .eq("tenant_id", args.context.scope.tenantId), "update review item status");
  return output;
}

async function bindSupabaseAutomationRule(db: SupabaseClient, args: PlatformOperationStoreArgs) {
  const output = buildAutomationRuleBindOutput(args);
  await writeSupabase(db.from("accelerator_automation_rules").upsert({
    rule_id: output.ruleId,
    tenant_id: args.context.scope.tenantId,
    portal_id: args.context.scope.portalId ?? null,
    run_id: args.context.runId,
    trigger_key: args.input.trigger,
    action_json: args.input.action,
    policy_gates: args.input.policyGates ?? [],
    status: output.status,
    bound_at: output.boundAt,
  }), "bind automation rule");
  return output;
}

async function recordSupabasePlatformOperationReceipt(db: SupabaseClient, receipt: AcceleratorPlatformOperationReceipt) {
  await writeSupabase(db.from("accelerator_platform_operation_receipts").upsert({
    receipt_id: receipt.receiptId,
    primitive_id: receipt.primitiveId,
    run_id: receipt.runId,
    tenant_id: receipt.tenantId,
    portal_id: receipt.portalId,
    actor_id: receipt.actorId,
    recorded_at: receipt.recordedAt,
    input_hash: receipt.inputHash,
    output_json: receipt.output,
  }), "record platform operation receipt");
}

async function listSupabasePlatformOperationReceipts(
  db: SupabaseClient,
  scope: Parameters<AcceleratorPlatformOperationStore["listPlatformOperationReceipts"]>[0],
) {
  let query = db.from("accelerator_platform_operation_receipts")
    .select("receipt_id,primitive_id,run_id,tenant_id,portal_id,actor_id,recorded_at,input_hash,output_json");
  if (scope?.tenantId) query = query.eq("tenant_id", scope.tenantId);
  if (scope?.portalId) query = query.eq("portal_id", scope.portalId);
  if (scope?.primitiveId) query = query.eq("primitive_id", scope.primitiveId);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to list platform operation receipts: ${readSupabaseErrorMessage(error)}`);
  return (Array.isArray(data) ? data : []).map((row) => ({
    schema: "accelerator.platform_operation_receipt" as const,
    version: 1 as const,
    receiptId: String(row.receipt_id),
    primitiveId: row.primitive_id as AcceleratorCallablePlatformOperationPrimitiveId,
    runId: String(row.run_id),
    tenantId: String(row.tenant_id),
    portalId: typeof row.portal_id === "string" ? row.portal_id : null,
    actorId: typeof row.actor_id === "string" ? row.actor_id : null,
    recordedAt: String(row.recorded_at),
    inputHash: String(row.input_hash),
    output: readRecord(row.output_json),
  }));
}

async function writeSupabase(query: PromiseLike<{ error: unknown }>, action: string) {
  const { error } = await query;
  if (error) throw new Error(`Failed to ${action}: ${readSupabaseErrorMessage(error)}`);
}

function readSupabaseErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "unknown Supabase error";
}
