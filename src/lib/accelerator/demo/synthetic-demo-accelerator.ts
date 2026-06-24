import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  deriveManagedObjectAllowedActions,
  deriveMissingManagedObjectFields,
  evaluateManagedObjectState,
  requireManagedObjectArchetype,
  type ManagedObjectFieldBag,
  type ManagedObjectState,
} from "@/lib/accelerator/managed-objects";

export const SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID = "tenant_demo_accelerator";
export const SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID = "00000000-0000-4000-8000-000000000020";
export const SYNTHETIC_DEMO_ACCELERATOR_TENANT_NAME = "Demo Accelerator Synthetic Tenant";
export const SYNTHETIC_DEMO_ACCELERATOR_ARCHETYPE_ID = "bfn_founder_member_object";
export const SYNTHETIC_DEMO_ACCELERATOR_FOUNDER_COUNT = 20;
export const SYNTHETIC_DEMO_ACCELERATOR_SEED_SOURCE = "synthetic_demo_accelerator_seed_v1";

export type SyntheticDemoFounderSeedRecord = {
  memberId: string;
  managedObjectId: string;
  founderName: string;
  email: string;
  ventureName: string;
  cohortId: string;
  cohortName: string;
  sector: string | null;
  stage: string;
  currentState: ManagedObjectState;
  sourceRefs: readonly string[];
  questionnaireResponseRef: string;
  documentSourceRef: string;
  fields: ManagedObjectFieldBag;
};

export type SyntheticDemoManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string;
  tenant_uuid: string;
  member_id: string;
  cohort_id: string;
  archetype_id: string;
  object_class: string;
  current_state: ManagedObjectState;
  lifecycle_version: number;
  canonical_fields_json: Record<string, unknown>;
  derived_fields_json: Record<string, unknown>;
  source_refs_json: readonly string[];
  questionnaire_refs_json: readonly string[];
  missing_fields_json: readonly string[];
  allowed_actions_json: readonly string[];
  policy_gates_json: readonly string[];
  review_required: boolean;
  created_at: string;
  updated_at: string;
};

export type SyntheticDemoContextPacketRow = {
  packet_id: string;
  tenant_id: string;
  tenant_uuid: string;
  scope_kind: "member" | "cohort" | "community";
  scope_id: string;
  version: number;
  packet_json: Record<string, unknown>;
  source_refs_json: readonly string[];
  visibility_policy_json: Record<string, unknown>;
  freshness_state: "fresh" | "stale" | "missing_context";
  redaction_policy: string;
  allowed_actions_json: readonly string[];
  generated_at: string;
};

export type SyntheticDemoToolConnectionRow = {
  connection_id: string;
  tenant_id: string;
  tenant_uuid: string;
  tool_id: "chatgpt" | "claude" | "manus";
  provider: string;
  auth_mode: "test_adapter";
  credential_ref: string;
  mcp_server_url: string;
  capability_grant_ids_json: readonly string[];
  health_status: "degraded";
  last_successful_call_at: null;
  last_callback_at: string | null;
  revoked_at: string | null;
};

export type SyntheticDemoCapabilityGrantRow = {
  grant_id: string;
  tenant_id: string;
  tenant_uuid: string;
  actor_id: string;
  tool_id: "chatgpt" | "claude" | "manus";
  capability_scopes_json: readonly string[];
  resource_filters_json: Record<string, unknown>;
  expires_at: string;
  revoked_at: string | null;
  created_by: string;
  created_at: string;
};

export type SyntheticDemoAcceleratorSeed = {
  tenant: {
    id: typeof SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID;
    slug: typeof SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID;
    name: typeof SYNTHETIC_DEMO_ACCELERATOR_TENANT_NAME;
    status: "active";
    settings: Record<string, unknown>;
    metadata: Record<string, unknown>;
  };
  seedDescriptor: {
    tenant_id: typeof SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID;
    tenant_uuid: typeof SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID;
    tenant_name: typeof SYNTHETIC_DEMO_ACCELERATOR_TENANT_NAME;
    seed_source: typeof SYNTHETIC_DEMO_ACCELERATOR_SEED_SOURCE;
  };
  cohorts: readonly {
    cohort_id: string;
    tenant_id: string;
    tenant_uuid: string;
    cohort_name: string;
    member_count: number;
  }[];
  founders: readonly SyntheticDemoFounderSeedRecord[];
  managedObjects: readonly SyntheticDemoManagedObjectRow[];
  contextPackets: readonly SyntheticDemoContextPacketRow[];
  toolConnections: readonly SyntheticDemoToolConnectionRow[];
  capabilityGrants: readonly SyntheticDemoCapabilityGrantRow[];
};

export type SyntheticDemoSeedDb = {
  from: (table: string) => {
    upsert: (value: unknown) => any;
  };
};

const STAGES = ["Prototype", "MVP", "Pilot", "Revenue-generating"] as const;
const SECTORS = ["synthetic health", "synthetic climate", "synthetic fintech", "synthetic education", "synthetic operations"] as const;
const GOALS = ["pilot partner discovery", "mentor matching", "sponsor readiness", "customer narrative", "operator cadence"] as const;
const OFFERS = ["peer feedback", "technical lessons", "customer interview notes", "program facilitation support"] as const;

export function buildSyntheticDemoAcceleratorSeed(args: {
  count?: number;
  generatedAt?: string | null;
} = {}): SyntheticDemoAcceleratorSeed {
  const count = args.count ?? SYNTHETIC_DEMO_ACCELERATOR_FOUNDER_COUNT;
  assertSyntheticDemoFounderCount(count);
  const generatedAt = args.generatedAt ?? "2026-05-20T00:00:00.000Z";
  const archetype = requireManagedObjectArchetype(SYNTHETIC_DEMO_ACCELERATOR_ARCHETYPE_ID);
  const founders = Array.from({ length: count }, (_, index) => buildFounderRecord(index + 1, generatedAt));
  const managedObjects = founders.map((founder) => buildManagedObjectRow({
    archetype,
    founder,
    generatedAt,
  }));
  const cohorts = ["demo_cohort_a", "demo_cohort_b"].map((cohortId) => ({
    cohort_id: cohortId,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    cohort_name: cohortId === "demo_cohort_a" ? "Demo Cohort A" : "Demo Cohort B",
    member_count: founders.filter((founder) => founder.cohortId === cohortId).length,
  }));

  const capabilityGrants = buildCapabilityGrantRows(generatedAt);
  return {
    tenant: {
      id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      slug: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      name: SYNTHETIC_DEMO_ACCELERATOR_TENANT_NAME,
      status: "active",
      settings: { accelerator: { syntheticDemo: true } },
      metadata: { seedSource: SYNTHETIC_DEMO_ACCELERATOR_SEED_SOURCE },
    },
    seedDescriptor: {
      tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      tenant_name: SYNTHETIC_DEMO_ACCELERATOR_TENANT_NAME,
      seed_source: SYNTHETIC_DEMO_ACCELERATOR_SEED_SOURCE,
    },
    cohorts,
    founders,
    managedObjects,
    contextPackets: [
      ...founders.map((founder) => buildMemberContextPacket(founder, managedObjects, generatedAt)),
      ...cohorts.map((cohort) => buildCohortContextPacket(cohort, founders, generatedAt)),
      buildCommunityContextPacket(founders, generatedAt),
    ],
    toolConnections: buildToolConnectionRows(generatedAt),
    capabilityGrants,
  };
}

export async function applySyntheticDemoAcceleratorSeed(args: {
  db: SyntheticDemoSeedDb;
  count?: number;
  generatedAt?: string | null;
}) {
  const seed = buildSyntheticDemoAcceleratorSeed({
    count: args.count,
    generatedAt: args.generatedAt,
  });

  await upsertOrThrow(args.db, "tenants", seed.tenant);
  await upsertOrThrow(args.db, "accelerator_synthetic_demo_cohorts", seed.cohorts);
  await upsertOrThrow(args.db, "accelerator_managed_objects", seed.managedObjects);
  await upsertOrThrow(args.db, "accelerator_tenant_context_packets", seed.contextPackets);
  await upsertOrThrow(args.db, "accelerator_tool_connections", seed.toolConnections);
  await upsertOrThrow(args.db, "accelerator_tool_capability_grants", seed.capabilityGrants);

  return {
    seed,
    counts: {
      tenants: 1,
      cohorts: seed.cohorts.length,
      founders: seed.founders.length,
      managedObjects: seed.managedObjects.length,
      contextPackets: seed.contextPackets.length,
      toolConnections: seed.toolConnections.length,
      capabilityGrants: seed.capabilityGrants.length,
    },
  };
}

export function assertSyntheticDemoFounderCount(count: number) {
  if (count !== SYNTHETIC_DEMO_ACCELERATOR_FOUNDER_COUNT) {
    throw new Error(`Synthetic demo accelerator seed must create exactly ${SYNTHETIC_DEMO_ACCELERATOR_FOUNDER_COUNT} founders; received ${count}.`);
  }
}

function buildFounderRecord(index: number, generatedAt: string): SyntheticDemoFounderSeedRecord {
  const number = String(index).padStart(3, "0");
  const memberId = `demo_founder_${number}`;
  const cohortId = index <= 10 ? "demo_cohort_a" : "demo_cohort_b";
  const cohortName = cohortId === "demo_cohort_a" ? "Demo Cohort A" : "Demo Cohort B";
  const state = stateForIndex(index);
  const questionnaireResponseRef = `questionnaire_response:${memberId}`;
  const documentSourceRef = `source_ref:${memberId}:synthetic_document_001`;
  const sourceRefs = [
    `source_ref:${memberId}:synthetic_questionnaire`,
    documentSourceRef,
  ];
  const sector = state === "intake_partial" ? null : SECTORS[(index - 1) % SECTORS.length];
  const fields = buildFounderFields({
    cohortId,
    documentSourceRef,
    generatedAt,
    index,
    memberId,
    questionnaireResponseRef,
    sector,
    sourceRefs,
    state,
  });

  return {
    memberId,
    managedObjectId: `managed_object_${memberId}`,
    founderName: `Demo Founder ${number}`,
    email: `founder_demo_${number}@example.invalid`,
    ventureName: `Demo Venture ${number}`,
    cohortId,
    cohortName,
    sector,
    stage: STAGES[(index - 1) % STAGES.length],
    currentState: state,
    sourceRefs,
    questionnaireResponseRef,
    documentSourceRef,
    fields,
  };
}

function buildFounderFields(args: {
  cohortId: string;
  documentSourceRef: string;
  generatedAt: string;
  index: number;
  memberId: string;
  questionnaireResponseRef: string;
  sector: string | null;
  sourceRefs: readonly string[];
  state: ManagedObjectState;
}): ManagedObjectFieldBag {
  const number = String(args.index).padStart(3, "0");
  const base: ManagedObjectFieldBag = {
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    source_ref: args.sourceRefs[0],
    source_refs: args.sourceRefs,
    created_at: args.generatedAt,
    external_member_id: args.memberId,
    founder_name: `Demo Founder ${number}`,
    email: `founder_demo_${number}@example.invalid`,
    company_name: `Demo Venture ${number}`,
    cohort_id: args.cohortId,
    stage: STAGES[(args.index - 1) % STAGES.length],
    one_line_description: `Synthetic one-line description for Demo Venture ${number}.`,
    current_goals: [GOALS[(args.index - 1) % GOALS.length]],
    open_to: ["synthetic mentor intros", "synthetic pilot partners"],
    asks: [`synthetic ask ${number}`],
    offers: [OFFERS[(args.index - 1) % OFFERS.length]],
    questionnaire_refs: [args.questionnaireResponseRef],
    questionnaire_response_refs: [args.questionnaireResponseRef],
    pitch_deck_ref: args.documentSourceRef,
    consent_status: "synthetic_granted",
  };

  if (args.sector) {
    base.sector = args.sector;
  }
  if (args.state === "ready_for_enrichment") {
    base.visibility_policy = {
      policy: "synthetic_demo_internal_only",
      allowedAudience: ["coarray_operator", "demo_accelerator_internal_user"],
    };
  }
  if (args.state === "intake_partial") {
    delete base.sector;
    if (args.index % 10 === 0) delete base.one_line_description;
    base.missing_fields = ["sector", ...(args.index % 10 === 0 ? ["one_line_description"] : [])];
  }

  return base;
}

function stateForIndex(index: number): ManagedObjectState {
  if (index % 5 === 0) return "intake_partial";
  if (index % 4 === 0) return "ready_for_enrichment";
  return "intake_complete";
}

function buildManagedObjectRow(args: {
  archetype: ReturnType<typeof requireManagedObjectArchetype>;
  founder: SyntheticDemoFounderSeedRecord;
  generatedAt: string;
}): SyntheticDemoManagedObjectRow {
  const evaluation = evaluateManagedObjectState({
    archetype: args.archetype,
    fields: args.founder.fields,
    state: args.founder.currentState,
  });
  const allowedActions = deriveManagedObjectAllowedActions({
    archetype: args.archetype,
    fields: args.founder.fields,
    state: args.founder.currentState,
  });
  const missingFields = deriveMissingManagedObjectFields({
    archetype: args.archetype,
    fields: args.founder.fields,
    state: args.founder.currentState,
  });
  const nextState = nextLifecycleState(args.founder.currentState);
  const objectMissingFields = missingFields.length > 0
    ? missingFields
    : nextState
      ? evaluation.missingFieldsByNextState[nextState] ?? []
      : [];
  const reviewStates: readonly ManagedObjectState[] = args.archetype.reviewPolicy.operatorReviewRequiredForStates;

  return {
    managed_object_id: args.founder.managedObjectId,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    member_id: args.founder.memberId,
    cohort_id: args.founder.cohortId,
    archetype_id: args.archetype.archetypeId,
    object_class: args.archetype.objectClass,
    current_state: args.founder.currentState,
    lifecycle_version: args.archetype.version,
    canonical_fields_json: args.founder.fields,
    derived_fields_json: {
      missingFieldsByState: evaluation.missingFieldsByNextState,
      currentStateReady: evaluation.readyForCurrentState,
    },
    source_refs_json: args.founder.sourceRefs,
    questionnaire_refs_json: [args.founder.questionnaireResponseRef],
    missing_fields_json: objectMissingFields,
    allowed_actions_json: allowedActions,
    policy_gates_json: evaluation.policyGates,
    review_required: reviewStates.includes(args.founder.currentState),
    created_at: args.generatedAt,
    updated_at: args.generatedAt,
  };
}

function nextLifecycleState(state: ManagedObjectState): ManagedObjectState | null {
  if (state === "created") return "intake_partial";
  if (state === "intake_partial") return "intake_complete";
  if (state === "intake_complete") return "ready_for_enrichment";
  if (state === "ready_for_enrichment") return "enrichment_running";
  if (state === "enrichment_running") return "awaiting_review";
  if (state === "awaiting_review") return "ready_to_emit";
  if (state === "ready_to_emit") return "portal_live";
  if (state === "portal_live") return "active_cycle";
  if (state === "active_cycle") return "stale_or_revision_requested";
  if (state === "stale_or_revision_requested") return "archived";
  return null;
}

function buildMemberContextPacket(
  founder: SyntheticDemoFounderSeedRecord,
  managedObjects: readonly SyntheticDemoManagedObjectRow[],
  generatedAt: string,
): SyntheticDemoContextPacketRow {
  const object = managedObjects.find((candidate) => candidate.member_id === founder.memberId);
  return {
    packet_id: `packet_member_${founder.memberId}`,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    scope_kind: "member",
    scope_id: founder.memberId,
    version: 1,
    packet_json: {
      memberId: founder.memberId,
      managedObjectId: founder.managedObjectId,
      founderName: founder.founderName,
      ventureName: founder.ventureName,
      cohortId: founder.cohortId,
      state: founder.currentState,
      missingFields: object?.missing_fields_json ?? [],
      sourceRefs: founder.sourceRefs,
    },
    source_refs_json: founder.sourceRefs,
    visibility_policy_json: { policy: "synthetic_demo_internal_only" },
    freshness_state: founder.currentState === "intake_partial" ? "missing_context" : "fresh",
    redaction_policy: "synthetic_demo_no_raw_source_payloads",
    allowed_actions_json: object?.allowed_actions_json ?? [],
    generated_at: generatedAt,
  };
}

function buildCohortContextPacket(
  cohort: SyntheticDemoAcceleratorSeed["cohorts"][number],
  founders: readonly SyntheticDemoFounderSeedRecord[],
  generatedAt: string,
): SyntheticDemoContextPacketRow {
  const members = founders.filter((founder) => founder.cohortId === cohort.cohort_id);
  return {
    packet_id: `packet_cohort_${cohort.cohort_id}`,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    scope_kind: "cohort",
    scope_id: cohort.cohort_id,
    version: 1,
    packet_json: {
      cohortId: cohort.cohort_id,
      cohortName: cohort.cohort_name,
      memberCount: members.length,
      memberIds: members.map((member) => member.memberId),
      syntheticSectors: [...new Set(members.map((member) => member.sector).filter(Boolean))],
    },
    source_refs_json: members.flatMap((member) => member.sourceRefs),
    visibility_policy_json: { policy: "synthetic_demo_internal_only" },
    freshness_state: members.some((member) => member.currentState === "intake_partial") ? "missing_context" : "fresh",
    redaction_policy: "synthetic_demo_no_raw_source_payloads",
    allowed_actions_json: ["coarray.get_cohort_context", "coarray.compare_members"],
    generated_at: generatedAt,
  };
}

function buildCommunityContextPacket(
  founders: readonly SyntheticDemoFounderSeedRecord[],
  generatedAt: string,
): SyntheticDemoContextPacketRow {
  return {
    packet_id: `packet_community_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}`,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    scope_kind: "community",
    scope_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    version: 1,
    packet_json: {
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      founderCount: founders.length,
      cohortCount: 2,
      missingContextCount: founders.filter((founder) => founder.currentState === "intake_partial").length,
      readyForEnrichmentCount: founders.filter((founder) => founder.currentState === "ready_for_enrichment").length,
    },
    source_refs_json: founders.flatMap((member) => member.sourceRefs),
    visibility_policy_json: { policy: "synthetic_demo_internal_only" },
    freshness_state: "missing_context",
    redaction_policy: "synthetic_demo_no_raw_source_payloads",
    allowed_actions_json: ["coarray.search_members", "coarray.get_community_snapshot"],
    generated_at: generatedAt,
  };
}

function buildToolConnectionRows(generatedAt: string): SyntheticDemoToolConnectionRow[] {
  return (["chatgpt", "claude", "manus"] as const).map((toolId) => ({
    connection_id: `connection_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_${toolId}`,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    tool_id: toolId,
    provider: toolId,
    auth_mode: "test_adapter",
    credential_ref: `secret://synthetic/${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}/${toolId}/test-adapter`,
    mcp_server_url: `mcp://coarray/${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}/${toolId}`,
    capability_grant_ids_json: [`grant_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_${toolId}_context`],
    health_status: "degraded",
    last_successful_call_at: null,
    last_callback_at: null,
    revoked_at: null,
  }));
}

function buildCapabilityGrantRows(generatedAt: string): SyntheticDemoCapabilityGrantRow[] {
  const expiresAt = "2026-12-31T23:59:59.000Z";
  return [{
    grant_id: `grant_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_chatgpt_context`,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    actor_id: "demo_internal_user_chatgpt",
    tool_id: "chatgpt",
    capability_scopes_json: ["member.search", "member.read", "deliverable.request"],
    resource_filters_json: { tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID },
    expires_at: expiresAt,
    revoked_at: null,
    created_by: "coarray_operator_demo",
    created_at: generatedAt,
  }, {
    grant_id: `grant_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_claude_context`,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    actor_id: "demo_internal_user_claude",
    tool_id: "claude",
    capability_scopes_json: ["member.read", "member.compare", "cohort.read", "community.read"],
    resource_filters_json: { tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID },
    expires_at: expiresAt,
    revoked_at: null,
    created_by: "coarray_operator_demo",
    created_at: generatedAt,
  }, {
    grant_id: `grant_${SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID}_manus_context`,
    tenant_id: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
    tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
    actor_id: "demo_internal_user_manus",
    tool_id: "manus",
    capability_scopes_json: ["member.search", "source.submit", "deliverable.request", "questionnaire.dispatch"],
    resource_filters_json: { tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID },
    expires_at: expiresAt,
    revoked_at: null,
    created_by: "coarray_operator_demo",
    created_at: generatedAt,
  }];
}

async function upsertOrThrow(db: SyntheticDemoSeedDb, table: string, value: unknown) {
  const response = await db.from(table).upsert(value);
  if (response.error) {
    throw new Error(response.error.message || `Failed to upsert ${table}.`);
  }
}

export function hashSyntheticDemoSeed(seed: SyntheticDemoAcceleratorSeed) {
  return hashAcceleratorPrimitiveValue({
    tenant: seed.tenant,
    seedDescriptor: seed.seedDescriptor,
    founderIds: seed.founders.map((founder) => founder.memberId),
    managedObjectIds: seed.managedObjects.map((object) => object.managed_object_id),
    packetIds: seed.contextPackets.map((packet) => packet.packet_id),
    grantIds: seed.capabilityGrants.map((grant) => grant.grant_id),
  });
}
