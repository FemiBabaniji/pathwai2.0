import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export type SuperAdminInboxSourceKind = "email_forward" | "meeting_notes" | "operator_note" | "client_upload" | "other";
export type SuperAdminInboxStatus = "new" | "triaged" | "in_progress" | "waiting_on_client" | "shipped" | "promoted";

export type SuperAdminInboxMemberOption = {
  companyName: string | null;
  label: string;
  managedObjectId: string;
  memberId: string;
  objectClass: string | null;
};

export type SuperAdminInboxWorkItem = {
  artifactRefs: readonly Record<string, unknown>[];
  automationStage: string;
  createdAt: string | null;
  handoffPlan: Record<string, unknown> | null;
  id: string;
  managedObjectId: string | null;
  memberId: string | null;
  memberLabel: string | null;
  ownerEmail: string | null;
  priority: string;
  repeatabilityScore: number;
  requestedOutcome: string;
  runbookArtifact: Record<string, unknown> | null;
  runbookCandidate: Record<string, unknown> | null;
  sourceExcerpt: string;
  sourceKind: SuperAdminInboxSourceKind;
  sourceRefs: readonly Record<string, unknown>[];
  status: SuperAdminInboxStatus;
  tenantId: string;
  title: string;
  triage: SuperAdminInboxTriageFields;
  updatedAt: string | null;
};

export type SuperAdminInboxTriageFields = {
  expectedArtifact: string | null;
  humanJudgmentNotes: string | null;
  latestArtifactLabel: string | null;
  latestArtifactUrl: string | null;
  manualOutcomeNotes: string | null;
  promotionTarget: string | null;
};

export type SuperAdminInboxTriageCompleteness = {
  complete: boolean;
  fields: readonly {
    complete: boolean;
    key: string;
    label: string;
    value: string | null;
  }[];
  missing: readonly string[];
};

export type SuperAdminInboxPageData = {
  backendConfigured: boolean;
  error: string | null;
  memberOptions: readonly SuperAdminInboxMemberOption[];
  platformAdminEmail: string | null;
  platformAdminInitials: string;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
  workItems: readonly SuperAdminInboxWorkItem[];
};

export type EaWorkItemRow = {
  artifact_refs_json: unknown;
  automation_stage: string | null;
  created_at: string | null;
  handoff_plan_json: unknown;
  id: string;
  managed_object_id: string | null;
  member_id: string | null;
  owner_email: string | null;
  priority: string | null;
  repeatability_score: number | null;
  requested_outcome: string | null;
  runbook_artifact_json: unknown;
  runbook_candidate_json: unknown;
  source_excerpt: string | null;
  source_kind: string | null;
  source_refs_json: unknown;
  status: string | null;
  tenant_id: string | null;
  title: string | null;
  triage_fields_json: unknown;
  updated_at: string | null;
};

type ManagedObjectRow = {
  canonical_fields_json: unknown;
  derived_fields_json: unknown;
  managed_object_id: string | null;
  member_id: string | null;
  object_class: string | null;
};

export async function buildSuperAdminInboxPageData(args: {
  db: Pick<SupabaseClient, "from"> | null;
  platformAdminEmail: string | null;
  platformAdminInitials: string;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}): Promise<SuperAdminInboxPageData> {
  const base = {
    backendConfigured: Boolean(args.db),
    memberOptions: [],
    platformAdminEmail: args.platformAdminEmail,
    platformAdminInitials: args.platformAdminInitials,
    selectedTenant: args.selectedTenant,
    tenantOptions: args.tenantOptions,
    workItems: [],
  } satisfies Omit<SuperAdminInboxPageData, "error">;
  if (!args.db) {
    return {
      ...base,
      error: "Database is not configured, so EA work capture cannot persist durable work items.",
    };
  }

  try {
    const memberOptions = await listInboxMemberOptions({
      db: args.db,
      selectedTenant: args.selectedTenant,
    });
    const membersByManagedObjectId = new Map(memberOptions.map((member) => [member.managedObjectId, member]));
    const workItems = await listInboxWorkItems({
      db: args.db,
      membersByManagedObjectId,
      selectedTenant: args.selectedTenant,
    });
    return {
      ...base,
      error: null,
      memberOptions,
      workItems,
    };
  } catch (error) {
    return {
      ...base,
      error: error instanceof Error ? error.message : "Failed to load EA work capture ledger.",
    };
  }
}

export async function captureSuperAdminInboxWorkItem(args: {
  actorEmail: string | null;
  actorUserId: string | null;
  db: Pick<SupabaseClient, "rpc">;
  input: {
    expectedArtifact: string | null;
    humanJudgmentNotes: string | null;
    managedObjectId: string | null;
    memberId: string | null;
    priority: string | null;
    requestedOutcome: string | null;
    sourceKind: string | null;
    sourceText: string | null;
    title: string | null;
  };
  selectedTenant: { tenantId: string; tenantSlug: string };
}): Promise<SuperAdminInboxWorkItem> {
  assertCaptureInput(args.input);
  const { data, error } = await args.db.rpc("accelerator_capture_ea_work_item", {
    p_created_by: args.actorUserId,
    p_created_by_email: args.actorEmail,
    p_expected_artifact: args.input.expectedArtifact,
    p_human_judgment_notes: args.input.humanJudgmentNotes,
    p_managed_object_id: args.input.managedObjectId,
    p_member_id: args.input.memberId,
    p_priority: args.input.priority ?? "normal",
    p_requested_outcome: args.input.requestedOutcome,
    p_source_excerpt: args.input.sourceText,
    p_source_kind: args.input.sourceKind,
    p_tenant_id: args.selectedTenant.tenantId,
    p_title: args.input.title,
  });
  if (error) {
    throw new Error(error.message);
  }
  return toInboxWorkItem(data as EaWorkItemRow, null);
}

export async function promoteSuperAdminInboxWorkItemToRunbookCandidate(args: {
  actorEmail: string | null;
  db: Pick<SupabaseClient, "rpc">;
  tenantId: string;
  workItemId: string;
}): Promise<SuperAdminInboxWorkItem> {
  const { data, error } = await args.db.rpc("accelerator_promote_ea_work_item_to_runbook_candidate", {
    p_actor_email: args.actorEmail,
    p_tenant_id: args.tenantId,
    p_work_item_id: args.workItemId,
  });
  if (error) {
    throw new Error(error.message);
  }
  return toInboxWorkItem(data as EaWorkItemRow, null);
}

export async function recordSuperAdminInboxWorkItemOutcome(args: {
  actorEmail: string | null;
  artifactLabel: string | null;
  artifactUrl: string | null;
  db: Pick<SupabaseClient, "rpc">;
  outcomeNotes: string | null;
  tenantId: string;
  workItemId: string;
}): Promise<SuperAdminInboxWorkItem> {
  if (!args.outcomeNotes) throw new Error("Outcome notes are required.");
  if (!args.artifactLabel) throw new Error("Artifact label is required.");
  const { data, error } = await args.db.rpc("accelerator_record_ea_work_item_outcome", {
    p_actor_email: args.actorEmail,
    p_artifact_label: args.artifactLabel,
    p_artifact_url: args.artifactUrl,
    p_outcome_notes: args.outcomeNotes,
    p_tenant_id: args.tenantId,
    p_work_item_id: args.workItemId,
  });
  if (error) {
    throw new Error(error.message);
  }
  return toInboxWorkItem(data as EaWorkItemRow, null);
}

export function computeSuperAdminInboxTriageCompleteness(item: SuperAdminInboxWorkItem | null): SuperAdminInboxTriageCompleteness {
  const fields = [
    { key: "tenant", label: "Tenant", value: item?.tenantId ?? null },
    { key: "source_refs", label: "Source refs", value: item && item.sourceRefs.length > 0 ? `${item.sourceRefs.length} source ref${item.sourceRefs.length === 1 ? "" : "s"}` : null },
    { key: "requested_outcome", label: "Requested outcome", value: item?.requestedOutcome ?? null },
    { key: "human_judgment", label: "Human judgment points", value: item?.triage.humanJudgmentNotes ?? null },
    { key: "expected_artifact", label: "Expected artifact", value: item?.triage.expectedArtifact ?? null },
    { key: "repeatability", label: "Repeatability score", value: item ? `${item.repeatabilityScore}/100` : null },
    { key: "promotion_target", label: "Promotion target", value: item?.triage.promotionTarget ?? null },
    { key: "manual_outcome", label: "Manual outcome", value: item?.triage.manualOutcomeNotes ?? null },
  ].map((field) => ({
    ...field,
    complete: Boolean(field.value && field.value.trim().length > 0),
  }));
  return {
    complete: fields.every((field) => field.complete),
    fields,
    missing: fields.filter((field) => !field.complete).map((field) => field.label),
  };
}

async function listInboxWorkItems(args: {
  db: Pick<SupabaseClient, "from">;
  membersByManagedObjectId: ReadonlyMap<string, SuperAdminInboxMemberOption>;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const tenantIds = tenantLookupIds(args.selectedTenant);
  const { data, error } = await args.db
    .from("accelerator_ea_work_items")
    .select("id, tenant_id, managed_object_id, member_id, title, source_kind, source_excerpt, requested_outcome, status, priority, owner_email, repeatability_score, automation_stage, source_refs_json, artifact_refs_json, triage_fields_json, runbook_candidate_json, runbook_artifact_json, handoff_plan_json, created_at, updated_at")
    .in("tenant_id", tenantIds)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return Array.isArray(data)
    ? data.map((row) => toInboxWorkItem(row as EaWorkItemRow, args.membersByManagedObjectId.get((row as EaWorkItemRow).managed_object_id ?? "") ?? null))
    : [];
}

async function listInboxMemberOptions(args: {
  db: Pick<SupabaseClient, "from">;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const { data, error } = await args.db
    .from("accelerator_managed_objects")
    .select("managed_object_id, member_id, object_class, canonical_fields_json, derived_fields_json")
    .in("tenant_id", tenantLookupIds(args.selectedTenant))
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error) return [];
  return Array.isArray(data)
    ? data.map(toInboxMemberOption).filter((option): option is SuperAdminInboxMemberOption => Boolean(option))
    : [];
}

export function toInboxWorkItem(row: EaWorkItemRow, member: SuperAdminInboxMemberOption | null): SuperAdminInboxWorkItem {
  return {
    artifactRefs: readRecordArray(row.artifact_refs_json),
    automationStage: row.automation_stage ?? "observed",
    createdAt: row.created_at,
    handoffPlan: readRecord(row.handoff_plan_json),
    id: row.id,
    managedObjectId: row.managed_object_id,
    memberId: row.member_id,
    memberLabel: member?.companyName ? `${member.label} / ${member.companyName}` : member?.label ?? row.member_id,
    ownerEmail: row.owner_email,
    priority: row.priority ?? "normal",
    repeatabilityScore: typeof row.repeatability_score === "number" ? row.repeatability_score : 0,
    requestedOutcome: row.requested_outcome ?? "",
    runbookArtifact: readRecord(row.runbook_artifact_json),
    runbookCandidate: readRecord(row.runbook_candidate_json),
    sourceExcerpt: row.source_excerpt ?? "",
    sourceKind: readSourceKind(row.source_kind),
    sourceRefs: readRecordArray(row.source_refs_json),
    status: readStatus(row.status),
    tenantId: row.tenant_id ?? "",
    title: row.title ?? "Untitled EA work item",
    triage: readTriageFields(row.triage_fields_json),
    updatedAt: row.updated_at,
  };
}

function toInboxMemberOption(row: ManagedObjectRow): SuperAdminInboxMemberOption | null {
  if (!row.managed_object_id || !row.member_id) return null;
  const canonical = readRecord(row.canonical_fields_json) ?? {};
  const derived = readRecord(row.derived_fields_json) ?? {};
  const label = readString(canonical.name)
    ?? readString(canonical.full_name)
    ?? readString(canonical.founder_name)
    ?? row.member_id;
  const companyName = readString(canonical.company)
    ?? readString(canonical.company_name)
    ?? readString(derived.company)
    ?? null;
  return {
    companyName,
    label,
    managedObjectId: row.managed_object_id,
    memberId: row.member_id,
    objectClass: row.object_class,
  };
}

function assertCaptureInput(input: {
  expectedArtifact: string | null;
  humanJudgmentNotes: string | null;
  requestedOutcome: string | null;
  sourceKind: string | null;
  sourceText: string | null;
  title: string | null;
}) {
  if (!input.title) throw new Error("Title is required.");
  if (!input.sourceKind || !isSourceKind(input.sourceKind)) throw new Error("A valid source kind is required.");
  if (!input.sourceText || input.sourceText.length < 10) throw new Error("Source text must include the real work request.");
  if (!input.requestedOutcome) throw new Error("Requested outcome is required.");
  if (!input.humanJudgmentNotes) throw new Error("Human judgment notes are required.");
  if (!input.expectedArtifact) throw new Error("Expected artifact is required.");
}

function tenantLookupIds(tenant: AcceleratorSolutionsTenantOption) {
  return [...new Set([tenant.tenantId, tenant.tenantSlug].filter((value): value is string => Boolean(value)))];
}

function readSourceKind(value: string | null): SuperAdminInboxSourceKind {
  return isSourceKind(value) ? value : "other";
}

function isSourceKind(value: string | null): value is SuperAdminInboxSourceKind {
  return value === "email_forward" || value === "meeting_notes" || value === "operator_note"
    || value === "client_upload" || value === "other";
}

function readStatus(value: string | null): SuperAdminInboxStatus {
  return value === "new"
    || value === "triaged"
    || value === "in_progress"
    || value === "waiting_on_client"
    || value === "shipped"
    || value === "promoted"
    ? value
    : "new";
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readRecordArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => Boolean(readRecord(item)))
    : [];
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readTriageFields(value: unknown): SuperAdminInboxTriageFields {
  const record = readRecord(value) ?? {};
  return {
    expectedArtifact: readString(record.expectedArtifact),
    humanJudgmentNotes: readString(record.humanJudgmentNotes),
    latestArtifactLabel: readString(record.latestArtifactLabel),
    latestArtifactUrl: readString(record.latestArtifactUrl),
    manualOutcomeNotes: readString(record.manualOutcomeNotes),
    promotionTarget: readString(record.promotionTarget),
  };
}
