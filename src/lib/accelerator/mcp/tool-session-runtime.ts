import {
  deriveManagedObjectActionDecision,
  requireManagedObjectArchetype,
  type ManagedObjectFieldBag,
  type ManagedObjectState,
} from "@/lib/accelerator/managed-objects";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

type ToolSessionDb = {
  from: (table: string) => any;
};

export type CoarrayToolSessionAuth = {
  actorId: string;
  grantId: string;
  tenantId: string;
  toolId: "chatgpt" | "claude" | "manus" | string;
};

type CapabilityGrant = {
  grant_id: string;
  tenant_id: string;
  tenant_uuid: string;
  actor_id: string;
  tool_id: string;
  capability_scopes_json: readonly string[];
  expires_at: string | null;
  resource_filters_json: Record<string, unknown>;
  revoked_at: string | null;
};

type ToolSessionStatus = "running" | "output_received" | "proposal_pending" | "ended" | "failed";

type ToolSessionRow = {
  session_id: string;
  tenant_id: string;
  tenant_uuid: string;
  actor_id: string;
  tool_id: string;
  grant_id: string;
  scope_kind: "member" | "cohort" | "community";
  scope_id: string;
  status: ToolSessionStatus;
  selected_context_packet_ids_json: readonly string[];
  returned_output_ids_json: readonly string[];
  receipt_ids_json: readonly string[];
};

type ManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string;
  tenant_uuid: string;
  member_id: string;
  cohort_id: string | null;
  archetype_id: string;
  current_state: ManagedObjectState;
  canonical_fields_json: ManagedObjectFieldBag;
  source_refs_json: readonly string[];
};

type ContextPacketRow = {
  packet_id: string;
  scope_kind: ToolSessionRow["scope_kind"];
  scope_id: string;
  managed_object_id: string | null;
  packet_json: Record<string, unknown>;
};

export async function launchCoarrayToolSession(args: {
  auth: CoarrayToolSessionAuth;
  db: ToolSessionDb;
  now?: () => string;
  scopeId: string;
  scopeKind: "member" | "cohort" | "community";
  selectedContextPacketIds: readonly string[];
}) {
  const now = args.now ?? (() => new Date().toISOString());
  const startedAt = now();
  const requiredScope = scopeReadScope(args.scopeKind);
  const grant = await requireToolSessionGrant(args.db, args.auth, requiredScope);
  await assertContextPacketsSelected(args.db, {
    packetIds: args.selectedContextPacketIds,
    scopeId: args.scopeId,
    scopeKind: args.scopeKind,
    tenantId: args.auth.tenantId,
  });
  const sessionId = `tool_session_${hashAcceleratorPrimitiveValue({
    actorId: args.auth.actorId,
    grantId: args.auth.grantId,
    packetIds: args.selectedContextPacketIds,
    scopeId: args.scopeId,
    scopeKind: args.scopeKind,
    startedAt,
    tenantId: args.auth.tenantId,
    toolId: args.auth.toolId,
  }).slice(0, 32)}`;
  const row = {
    session_id: sessionId,
    tenant_id: args.auth.tenantId,
    tenant_uuid: grant.tenant_uuid,
    actor_id: args.auth.actorId,
    tool_id: args.auth.toolId,
    grant_id: args.auth.grantId,
    scope_kind: args.scopeKind,
    scope_id: args.scopeId,
    selected_context_packet_ids_json: args.selectedContextPacketIds,
    status: "running",
    returned_output_ids_json: [],
    receipt_ids_json: [],
    started_at: startedAt,
    ended_at: null,
  };
  const response = await args.db.from("accelerator_tool_sessions").upsert(row);
  if (response.error) throw new Error(response.error.message || "Failed to launch tool session.");
  return {
    schema: "coarray.tool_session" as const,
    version: 1 as const,
    sessionId,
    status: "running" as const,
    selectedContextPacketIds: args.selectedContextPacketIds,
  };
}

export async function recordCoarrayToolSessionOutputProposal(args: {
  db: ToolSessionDb;
  managedObjectId: string;
  now?: () => string;
  output: Record<string, unknown>;
  outputKind: "proposal" | "deliverable_request" | "source_attachment";
  requestedAction?: string;
  sessionId: string;
  targetState?: ManagedObjectState;
}) {
  const now = args.now ?? (() => new Date().toISOString());
  const session = await requireToolSession(args.db, args.sessionId);
  const object = await requireManagedObjectRow(args.db, session.tenant_id, args.managedObjectId);
  const requestedAction = args.requestedAction ?? "attach_tool_output_for_review";
  const targetState = args.targetState ?? "awaiting_review";
  const archetype = requireManagedObjectArchetype(object.archetype_id);
  const receivedAt = now();
  const primitiveRunIds = readStringArray(object.canonical_fields_json.primitive_runs);
  const activeTemporalWorkflowId = readString(object.canonical_fields_json.active_temporal_workflow_id);
  const inputHash = hashAcceleratorPrimitiveValue({
    managedObjectId: args.managedObjectId,
    outputKind: args.outputKind,
    sessionId: args.sessionId,
  });
  const outputHash = hashAcceleratorPrimitiveValue(args.output);
  const receiptId = `managed_object_receipt_${hashAcceleratorPrimitiveValue({
    inputHash,
    outputHash,
    runtimeDecision: "review_required",
    sessionId: args.sessionId,
  }).slice(0, 32)}`;
  const outputId = `tool_output_${hashAcceleratorPrimitiveValue({
    managedObjectId: args.managedObjectId,
    outputHash,
    outputKind: args.outputKind,
    receiptId,
    sessionId: args.sessionId,
    tenantId: session.tenant_id,
  }).slice(0, 32)}`;
  const proposalId = `runtime_proposal_${hashAcceleratorPrimitiveValue({
    managedObjectId: args.managedObjectId,
    outputId,
    receiptId,
  }).slice(0, 32)}`;
  let claim: ToolSessionOutputClaim | null = null;

  let decision;
  try {
    if (session.status !== "running") {
      throw new Error(`Tool output can only be recorded for a running active session; received ${session.status}.`);
    }
    await requireToolSessionGrant(args.db, {
      actorId: session.actor_id,
      grantId: session.grant_id,
      tenantId: session.tenant_id,
      toolId: session.tool_id,
    }, requiredCapabilityScopeForOutput(args.outputKind));
    await assertManagedObjectMatchesToolSessionScope(args.db, session, object);
    decision = deriveManagedObjectActionDecision({
      archetype,
      action: requestedAction,
      fields: object.canonical_fields_json,
      state: object.current_state,
    });
    if (!decision.allowed) {
      throw new Error(`Tool output cannot become a runtime proposal: ${decision.reason}.`);
    }
    if (args.outputKind === "deliverable_request" && primitiveRunIds.length === 0) {
      throw new Error("Deliverable output proposals require primitive run lineage from the active managed-object runtime.");
    }
    claim = await claimRunningToolSessionForOutput(args.db, {
      inputHash,
      outputId,
      outputHash,
      receiptId,
      session,
    });
  } catch (error) {
    await recordDeniedToolOutputReceipt(args.db, {
      inputHash,
      object,
      outputHash,
      reason: error instanceof Error ? error.message : "Tool output proposal denied.",
      receivedAt,
      requestedAction,
      selectedContextPacketIds: session.selected_context_packet_ids_json,
      session,
    });
    throw error;
  }

  if (!claim) throw new Error("Tool output session claim was not created.");

  const outputInsert = await args.db.from("accelerator_tool_session_outputs").upsert({
    output_id: outputId,
    tenant_id: session.tenant_id,
    tenant_uuid: session.tenant_uuid,
    session_id: args.sessionId,
    actor_id: session.actor_id,
    tool_id: session.tool_id,
    output_kind: args.outputKind,
    output_json: args.output,
    source_refs_json: object.source_refs_json,
    input_hash: inputHash,
    output_hash: outputHash,
    receipt_id: receiptId,
    received_at: receivedAt,
  });
  if (outputInsert.error) throw new Error(outputInsert.error.message || "Failed to record tool session output.");

  const receiptInsert = await args.db.from("accelerator_managed_object_receipts").upsert({
    receipt_id: receiptId,
    tenant_id: session.tenant_id,
    tenant_uuid: session.tenant_uuid,
    managed_object_id: args.managedObjectId,
    receipt_kind: "tool_output_runtime_proposal",
    input_hash: inputHash,
    output_hash: outputHash,
    source_refs_json: object.source_refs_json,
    lineage_json: {
      grantId: session.grant_id,
      activeTemporalWorkflowId,
      outputId,
      primitiveRunIds,
      sessionId: args.sessionId,
      toolId: session.tool_id,
    },
    runtime_decision: "review_required",
    created_at: receivedAt,
  });
  if (receiptInsert.error) throw new Error(receiptInsert.error.message || "Failed to record tool output receipt.");

  const proposalInsert = await args.db.from("accelerator_managed_object_runtime_proposals").upsert({
    proposal_id: proposalId,
    tenant_id: session.tenant_id,
    tenant_uuid: session.tenant_uuid,
    managed_object_id: args.managedObjectId,
    session_id: args.sessionId,
    output_id: outputId,
    proposal_kind: proposalKindForOutput(args.outputKind),
    requested_action: requestedAction,
    target_state: targetState,
    status: "pending_review",
    review_required: archetype.reviewPolicy.operatorReviewRequiredForStates.some((state) => state === targetState)
      || archetype.reviewPolicy.operatorReviewRequiredForActions.some((action) => action === requestedAction),
    policy_decision_json: decision,
    lineage_json: {
      grantId: session.grant_id,
      activeTemporalWorkflowId,
      inputHash,
      outputHash,
      primitiveRunIds,
      receiptId,
      selectedContextPacketIds: session.selected_context_packet_ids_json,
      sessionId: args.sessionId,
      sessionClaimId: claim.claimId,
    },
    receipt_id: receiptId,
    created_at: receivedAt,
    reviewed_at: null,
    reviewed_by: null,
  });
  if (proposalInsert.error) throw new Error(proposalInsert.error.message || "Failed to record runtime proposal.");

  return {
    schema: "coarray.tool_session_output_runtime_proposal" as const,
    version: 1 as const,
    outputId,
    proposalId,
    receiptId,
    runtimeDecision: "review_required" as const,
    sessionId: args.sessionId,
    status: "pending_review" as const,
  };
}

async function requireToolSessionGrant(
  db: ToolSessionDb,
  auth: CoarrayToolSessionAuth,
  requiredScope: string,
) {
  const { data, error } = await db
    .from("accelerator_tool_capability_grants")
    .select("*")
    .eq("tenant_id", auth.tenantId)
    .eq("grant_id", auth.grantId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load tool session grant.");
  const grant = parseGrant(data);
  if (!grant || grant.actor_id !== auth.actorId || grant.tool_id !== auth.toolId || grant.revoked_at) {
    throw new Error("Tool session requires an active capability grant for this actor and tool.");
  }
  if (grant.expires_at && Date.parse(grant.expires_at) <= Date.now()) {
    throw new Error("Tool session capability grant has expired.");
  }
  if (grant.resource_filters_json.tenantId !== auth.tenantId) {
    throw new Error("Tool session capability grant resource filter does not include this tenant.");
  }
  if (!grant.capability_scopes_json.includes(requiredScope)) {
    throw new Error(`Tool session capability grant does not include ${requiredScope}.`);
  }
  return grant;
}

async function assertContextPacketsSelected(db: ToolSessionDb, args: {
  packetIds: readonly string[];
  scopeId: string;
  scopeKind: ToolSessionRow["scope_kind"];
  tenantId: string;
}) {
  if (args.packetIds.length === 0) throw new Error("Tool session requires selected context packets.");
  const packets = await loadContextPackets(db, args.tenantId, args.packetIds);
  for (const packet of packets) {
    if (packet.scope_kind !== args.scopeKind || packet.scope_id !== args.scopeId) {
      throw new Error(`Selected context packet ${packet.packet_id} does not match the tool session scope.`);
    }
  }
}

async function requireToolSession(db: ToolSessionDb, sessionId: string): Promise<ToolSessionRow> {
  const { data, error } = await db
    .from("accelerator_tool_sessions")
    .select("*")
    .eq("session_id", sessionId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load tool session.");
  const session = parseToolSession(data);
  if (!session) throw new Error(`Tool session ${sessionId} was not found.`);
  return session;
}

async function requireManagedObjectRow(
  db: ToolSessionDb,
  tenantId: string,
  managedObjectId: string,
): Promise<ManagedObjectRow> {
  const { data, error } = await db
    .from("accelerator_managed_objects")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("managed_object_id", managedObjectId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load managed object for tool output.");
  const row = parseManagedObjectRow(data);
  if (!row) throw new Error(`Managed object ${managedObjectId} was not found for tool output.`);
  return row;
}

function scopeReadScope(scopeKind: ToolSessionRow["scope_kind"]) {
  if (scopeKind === "member") return "member.read";
  if (scopeKind === "cohort") return "cohort.read";
  return "community.read";
}

function proposalKindForOutput(outputKind: "proposal" | "deliverable_request" | "source_attachment") {
  if (outputKind === "deliverable_request") return "deliverable_request";
  if (outputKind === "source_attachment") return "source_attachment";
  return "runtime_action";
}

function parseGrant(value: unknown): CapabilityGrant | null {
  const record = readRecord(value);
  const grantId = readString(record.grant_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const actorId = readString(record.actor_id);
  const toolId = readString(record.tool_id);
  if (!grantId || !tenantId || !tenantUuid || !actorId || !toolId) return null;
  return {
    grant_id: grantId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    actor_id: actorId,
    tool_id: toolId,
    capability_scopes_json: readStringArray(record.capability_scopes_json),
    expires_at: readString(record.expires_at),
    resource_filters_json: readRecord(record.resource_filters_json),
    revoked_at: readString(record.revoked_at),
  };
}

function parseToolSession(value: unknown): ToolSessionRow | null {
  const record = readRecord(value);
  const sessionId = readString(record.session_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const actorId = readString(record.actor_id);
  const toolId = readString(record.tool_id);
  const grantId = readString(record.grant_id);
  const scopeKind = readToolSessionScopeKind(record.scope_kind);
  const scopeId = readString(record.scope_id);
  const status = readToolSessionStatus(record.status);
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
    returned_output_ids_json: readStringArray(record.returned_output_ids_json),
    receipt_ids_json: readStringArray(record.receipt_ids_json),
  };
}

function parseManagedObjectRow(value: unknown): ManagedObjectRow | null {
  const record = readRecord(value);
  const managedObjectId = readString(record.managed_object_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const memberId = readString(record.member_id);
  const archetypeId = readString(record.archetype_id);
  const state = readString(record.current_state) as ManagedObjectState | null;
  if (!managedObjectId || !tenantId || !tenantUuid || !memberId || !archetypeId || !state) return null;
  return {
    managed_object_id: managedObjectId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    member_id: memberId,
    cohort_id: readString(record.cohort_id),
    archetype_id: archetypeId,
    current_state: state,
    canonical_fields_json: readManagedObjectFieldBag(record.canonical_fields_json),
    source_refs_json: readStringArray(record.source_refs_json),
  };
}

async function assertManagedObjectMatchesToolSessionScope(
  db: ToolSessionDb,
  session: ToolSessionRow,
  object: ManagedObjectRow,
) {
  if (session.scope_kind === "member" && object.member_id !== session.scope_id) {
    throw new Error("Returned tool output managed object does not match the member-scoped tool session.");
  }
  if (session.scope_kind === "cohort" && object.cohort_id !== session.scope_id) {
    throw new Error("Returned tool output managed object does not match the cohort-scoped tool session.");
  }
  if (session.scope_kind === "community" && object.tenant_id !== session.scope_id) {
    throw new Error("Returned tool output managed object does not match the community-scoped tool session.");
  }

  const packets = await loadContextPackets(db, session.tenant_id, session.selected_context_packet_ids_json);
  for (const packet of packets) {
    if (packet.scope_kind !== session.scope_kind || packet.scope_id !== session.scope_id) {
      throw new Error(`Selected context packet ${packet.packet_id} no longer matches the tool session scope.`);
    }
    if (!packet.managed_object_id && packet.scope_kind === "member") {
      throw new Error(`Selected member context packet ${packet.packet_id} does not bind a managed object.`);
    }
    if (packet.managed_object_id && packet.managed_object_id !== object.managed_object_id) {
      throw new Error("Returned tool output managed object does not match the selected context packet.");
    }
  }
}

type ToolSessionOutputClaim = {
  claimId: string;
};

async function claimRunningToolSessionForOutput(db: ToolSessionDb, args: {
  inputHash: string;
  outputId: string;
  outputHash: string;
  receiptId: string;
  session: ToolSessionRow;
}): Promise<ToolSessionOutputClaim> {
  const claimId = `tool_session_output_claim_${hashAcceleratorPrimitiveValue({
    inputHash: args.inputHash,
    outputHash: args.outputHash,
    sessionId: args.session.session_id,
  }).slice(0, 32)}`;
  const response = await db
    .from("accelerator_tool_sessions")
    .update({
      status: "proposal_pending",
      returned_output_ids_json: [...new Set([...args.session.returned_output_ids_json, args.outputId])],
      receipt_ids_json: [...new Set([...args.session.receipt_ids_json, args.receiptId])],
    })
    .eq("tenant_id", args.session.tenant_id)
    .eq("session_id", args.session.session_id)
    .eq("status", "running")
    .select("session_id");
  assertUpdatedRows(response, "Failed to claim running tool session for returned output.");
  return { claimId };
}

async function loadContextPackets(
  db: ToolSessionDb,
  tenantId: string,
  packetIds: readonly string[],
): Promise<ContextPacketRow[]> {
  const packets: ContextPacketRow[] = [];
  for (const packetId of packetIds) {
    const { data, error } = await db
      .from("accelerator_tenant_context_packets")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("packet_id", packetId)
      .maybeSingle();
    if (error) throw new Error(error.message || "Failed to load selected context packet.");
    const record = readRecord(data);
    const parsed = parseContextPacket(record);
    if (!parsed) throw new Error(`Selected context packet ${packetId} was not found.`);
    packets.push(parsed);
  }
  return packets;
}

async function recordDeniedToolOutputReceipt(db: ToolSessionDb, args: {
  inputHash: string;
  object: ManagedObjectRow;
  outputHash: string;
  reason: string;
  receivedAt: string;
  requestedAction: string;
  selectedContextPacketIds: readonly string[];
  session: ToolSessionRow;
}) {
  const receiptId = `managed_object_receipt_${hashAcceleratorPrimitiveValue({
    inputHash: args.inputHash,
    outputHash: args.outputHash,
    reason: args.reason,
    runtimeDecision: "denied",
    sessionId: args.session.session_id,
  }).slice(0, 32)}`;
  const response = await db.from("accelerator_managed_object_receipts").upsert({
    receipt_id: receiptId,
    tenant_id: args.session.tenant_id,
    tenant_uuid: args.session.tenant_uuid,
    managed_object_id: args.object.managed_object_id,
    receipt_kind: "tool_output_runtime_proposal_denied",
    input_hash: args.inputHash,
    output_hash: args.outputHash,
    source_refs_json: args.object.source_refs_json,
    lineage_json: {
      denialReason: args.reason,
      grantId: args.session.grant_id,
      requestedAction: args.requestedAction,
      selectedContextPacketIds: args.selectedContextPacketIds,
      sessionId: args.session.session_id,
      toolId: args.session.tool_id,
    },
    runtime_decision: "denied",
    created_at: args.receivedAt,
  });
  if (response.error) throw new Error(response.error.message || "Failed to record denied tool output receipt.");
}

function parseContextPacket(value: unknown): ContextPacketRow | null {
  const record = readRecord(value);
  const packetId = readString(record.packet_id);
  const scopeKind = readToolSessionScopeKind(record.scope_kind);
  const scopeId = readString(record.scope_id);
  if (!packetId || !scopeKind || !scopeId) return null;
  return {
    packet_id: packetId,
    scope_kind: scopeKind,
    scope_id: scopeId,
    managed_object_id: readString(readRecord(record.packet_json).managedObjectId),
    packet_json: readRecord(record.packet_json),
  };
}

function assertUpdatedRows(response: { data?: unknown; error?: unknown }, defaultMessage: string) {
  if (response.error) {
    const record = readRecord(response.error);
    throw new Error(readString(record.message) ?? defaultMessage);
  }
  if (Array.isArray(response.data) && response.data.length === 0) {
    throw new Error(`${defaultMessage} No rows matched.`);
  }
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readManagedObjectFieldBag(value: unknown): ManagedObjectFieldBag {
  return readRecord(value) as ManagedObjectFieldBag;
}

function readToolSessionScopeKind(value: unknown): ToolSessionRow["scope_kind"] | null {
  const scopeKind = readString(value);
  return scopeKind === "member" || scopeKind === "cohort" || scopeKind === "community" ? scopeKind : null;
}

function readToolSessionStatus(value: unknown): ToolSessionStatus | null {
  const status = readString(value);
  return status === "running"
    || status === "output_received"
    || status === "proposal_pending"
    || status === "ended"
    || status === "failed"
    ? status
    : null;
}

function requiredCapabilityScopeForOutput(outputKind: "proposal" | "deliverable_request" | "source_attachment") {
  if (outputKind === "deliverable_request") return "deliverable.request";
  if (outputKind === "source_attachment") return "source.submit";
  return "runtime.proposal";
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}
