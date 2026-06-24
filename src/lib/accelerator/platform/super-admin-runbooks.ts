import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildSuperAdminInboxPageData,
  toInboxWorkItem,
  type EaWorkItemRow,
  type SuperAdminInboxPageData,
  type SuperAdminInboxWorkItem,
} from "@/lib/accelerator/platform/super-admin-inbox";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export type SuperAdminRunbooksPageData = Omit<SuperAdminInboxPageData, "workItems"> & {
  runbooks: readonly SuperAdminInboxWorkItem[];
};

export async function buildSuperAdminRunbooksPageData(args: {
  db: Pick<SupabaseClient, "from"> | null;
  platformAdminEmail: string | null;
  platformAdminInitials: string;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}): Promise<SuperAdminRunbooksPageData> {
  const data = await buildSuperAdminInboxPageData(args);
  return {
    backendConfigured: data.backendConfigured,
    error: data.error,
    memberOptions: data.memberOptions,
    platformAdminEmail: data.platformAdminEmail,
    platformAdminInitials: data.platformAdminInitials,
    runbooks: data.workItems.filter((item) => Boolean(item.runbookArtifact)),
    selectedTenant: data.selectedTenant,
    tenantOptions: data.tenantOptions,
  };
}

export async function updateSuperAdminRunbookPromptFunction(args: {
  actorEmail: string | null;
  db: Pick<SupabaseClient, "from">;
  input: {
    aiConnectionLabel: string | null;
    inputInstructions: string | null;
    outputLabel: string | null;
    prompt: string | null;
  };
  tenantId: string;
  workItemId: string;
}): Promise<SuperAdminInboxWorkItem> {
  const inputInstructions = assertNonEmpty(args.input.inputInstructions, "Input instructions");
  const aiConnectionLabel = assertNonEmpty(args.input.aiConnectionLabel, "AI connection");
  const prompt = assertNonEmpty(args.input.prompt, "Prompt");
  const outputLabel = assertNonEmpty(args.input.outputLabel, "Output label");
  const { data: currentRow, error: readError } = await args.db
    .from("accelerator_ea_work_items")
    .select(eaWorkItemSelectColumns)
    .eq("id", args.workItemId)
    .eq("tenant_id", args.tenantId)
    .maybeSingle();
  if (readError) throw new Error(readError.message || "Failed to load runbook.");
  const row = currentRow as EaWorkItemRow | null;
  if (!row) throw new Error("Runbook work item was not found.");
  const runbookArtifact = readRecord(row.runbook_artifact_json);
  if (!runbookArtifact) throw new Error("Runbook artifact has not been generated yet.");
  const reusablePromptModule = readRecord(runbookArtifact.reusablePromptModule) ?? {};
  const nextRunbookArtifact = {
    ...runbookArtifact,
    promptFunction: {
      aiConnectionLabel,
      inputInstructions,
      outputLabel,
      updatedAt: new Date().toISOString(),
      updatedBy: args.actorEmail,
    },
    reusablePromptModule: {
      ...reusablePromptModule,
      prompt,
    },
  };
  const triageFields = {
    ...(readRecord(row.triage_fields_json) ?? {}),
    expectedArtifact: outputLabel,
  };
  const { data, error } = await args.db
    .from("accelerator_ea_work_items")
    .update({
      runbook_artifact_json: nextRunbookArtifact,
      triage_fields_json: triageFields,
    })
    .eq("id", args.workItemId)
    .eq("tenant_id", args.tenantId)
    .select(eaWorkItemSelectColumns)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to update runbook prompt function.");
  if (!data) throw new Error("Runbook prompt function update did not return a work item.");
  return toInboxWorkItem(data as EaWorkItemRow, null);
}

const eaWorkItemSelectColumns = "id, tenant_id, managed_object_id, member_id, title, source_kind, source_excerpt, requested_outcome, status, priority, owner_email, repeatability_score, automation_stage, source_refs_json, artifact_refs_json, triage_fields_json, runbook_candidate_json, runbook_artifact_json, handoff_plan_json, created_at, updated_at";

function assertNonEmpty(value: string | null, label: string) {
  const trimmed = value?.trim();
  if (!trimmed) throw new Error(`${label} is required.`);
  return trimmed;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}
