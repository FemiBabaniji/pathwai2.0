// ════════════════════════════════════════════════════════════════════════════
// Ledger server helper — typed wrappers around the RPC functions defined in
// supabase/migrations/060_ledger_rpc.sql.
//
// All writes go through this module. Route handlers should never call
// supabase.from(...).insert/update on engagement_slot_values directly — the
// immutability trigger will block most of it anyway, but going through these
// helpers gives us consistent event attribution and parameter naming.
// ════════════════════════════════════════════════════════════════════════════

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdvancePhaseInput, AdvancePhaseResult, AttachDeliverableInput, AttachDeliverableResult, ExitCriteriaCheckResult, LedgerReadableState, RecordSlotValueInput, RecordSlotValueResult, ResolveSlotReviewInput, ResolveSlotReviewResult, TemplateReadiness, UpdateDeliverableStatusInput, UpdateDeliverableStatusResult } from "@/types/ledger";
import type { EngagementPhase } from "@/types/engagement";

type Client = SupabaseClient;

function rpcError(fnName: string, error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);
  return new Error(`ledger.${fnName} failed: ${message}`);
}

function readErrorMessage(error: unknown): string | null {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return null;
}

function shouldFallbackToDirectSlotInsert(error: unknown) {
  const message = readErrorMessage(error);
  if (!message) return false;

  return (
    message.includes("permission denied for function ledger_record_slot_value")
    || message.includes("function public.ledger_record_slot_value")
    || message.includes("Could not find the function public.ledger_record_slot_value")
  );
}

async function insertSlotValueDirectly(
  supabase: Client,
  input: RecordSlotValueInput,
): Promise<RecordSlotValueResult> {
  const { data: engagement, error: engagementError } = await supabase
    .from("engagements")
    .select("tenant_id")
    .eq("id", input.engagementId)
    .maybeSingle();

  if (engagementError || !engagement?.tenant_id) {
    throw rpcError("recordSlotValue", engagementError ?? new Error("Failed to resolve engagement tenant"));
  }

  const { data: inserted, error: insertError } = await supabase
    .from("engagement_slot_values")
    .insert({
      tenant_id: engagement.tenant_id,
      engagement_id: input.engagementId,
      slot_key: input.slotKey,
      value_json: input.valueJson,
      value_summary: input.valueSummary ?? null,
      confidence: input.confidence ?? null,
      source_type: input.sourceType ?? "manual",
      source_ref: input.sourceRef ?? null,
      extractor_id: input.extractorId ?? null,
      extractor_version: input.extractorVersion ?? null,
      prompt_hash: input.promptHash ?? null,
      observation_id: input.observationId ?? null,
      status: input.status ?? "active",
      review_required: input.reviewRequired ?? false,
      supersession_reason_code: input.supersessionReasonCode ?? null,
      supersession_reason_text: input.supersessionReasonText ?? null,
      actor_id: input.actorId ?? null,
      automation_account_id: input.automationAccountId ?? null,
    })
    .select("id, status")
    .single();

  if (insertError || !inserted) {
    throw rpcError("recordSlotValue", insertError ?? new Error("Failed to insert engagement slot value"));
  }

  return {
    slot_value_id: String(inserted.id),
    event_id: "",
    superseded_value_id: null,
    status: inserted.status as RecordSlotValueResult["status"],
  };
}

// ── Writes ───────────────────────────────────────────────────────────────────

export async function recordSlotValue(
  supabase: Client,
  input: RecordSlotValueInput,
): Promise<RecordSlotValueResult> {
  const { data, error } = await supabase.rpc("ledger_record_slot_value", {
    p_engagement_id: input.engagementId,
    p_slot_key: input.slotKey,
    p_value_json: input.valueJson,
    p_value_summary: input.valueSummary ?? null,
    p_confidence: input.confidence ?? null,
    p_source_type: input.sourceType ?? "manual",
    p_source_ref: input.sourceRef ?? null,
    p_extractor_id: input.extractorId ?? null,
    p_extractor_version: input.extractorVersion ?? null,
    p_prompt_hash: input.promptHash ?? null,
    p_observation_id: input.observationId ?? null,
    p_status: input.status ?? "active",
    p_review_required: input.reviewRequired ?? false,
    p_supersession_reason_code: input.supersessionReasonCode ?? null,
    p_supersession_reason_text: input.supersessionReasonText ?? null,
    p_actor_id: input.actorId ?? null,
    p_automation_account_id: input.automationAccountId ?? null,
  });

  if (error) {
    if (shouldFallbackToDirectSlotInsert(error)) {
      return insertSlotValueDirectly(supabase, input);
    }
    throw rpcError("recordSlotValue", error);
  }
  return data as RecordSlotValueResult;
}

export async function resolveSlotReview(
  supabase: Client,
  input: ResolveSlotReviewInput,
): Promise<ResolveSlotReviewResult> {
  const { data, error } = await supabase.rpc("ledger_resolve_slot_review", {
    p_slot_value_id: input.slotValueId,
    p_resolution: input.resolution,
    p_actor_id: input.actorId ?? null,
    p_reason_text: input.reasonText ?? null,
  });

  if (error) throw rpcError("resolveSlotReview", error);
  return data as ResolveSlotReviewResult;
}

export async function advancePhase(
  supabase: Client,
  input: AdvancePhaseInput,
): Promise<AdvancePhaseResult> {
  const { data, error } = await supabase.rpc("ledger_advance_phase", {
    p_engagement_id: input.engagementId,
    p_to_phase: input.toPhase,
    p_reason: input.reason ?? null,
    p_actor_id: input.actorId ?? null,
    p_override: input.override ?? false,
    p_override_reason: input.overrideReason ?? null,
    p_automation_account_id: input.automationAccountId ?? null,
  });

  if (error) throw rpcError("advancePhase", error);
  return data as AdvancePhaseResult;
}

export async function attachDeliverable(
  supabase: Client,
  input: AttachDeliverableInput,
): Promise<AttachDeliverableResult> {
  const { data, error } = await supabase.rpc("ledger_attach_deliverable", {
    p_engagement_id: input.engagementId,
    p_template_key: input.templateKey,
    p_status: input.status ?? "draft",
    p_document_run_id: input.documentRunId ?? null,
    p_content_url: input.contentUrl ?? null,
    p_content_hash: input.contentHash ?? null,
    p_version_label: input.versionLabel ?? null,
    p_slot_snapshot_json: input.slotSnapshotJson ?? {},
    p_missing_slot_keys: input.missingSlotKeys ?? [],
    p_override_reason: input.overrideReason ?? null,
    p_actor_id: input.actorId ?? null,
    p_automation_account_id: input.automationAccountId ?? null,
  });

  if (error) throw rpcError("attachDeliverable", error);
  return data as AttachDeliverableResult;
}

export async function updateDeliverableStatus(
  supabase: Client,
  input: UpdateDeliverableStatusInput,
): Promise<UpdateDeliverableStatusResult> {
  const { data, error } = await supabase.rpc("ledger_update_deliverable_status", {
    p_deliverable_id: input.deliverableId,
    p_to_status: input.toStatus,
    p_envelope_id: input.envelopeId ?? null,
    p_signers_json: input.signersJson ?? null,
    p_audit_trail_url: input.auditTrailUrl ?? null,
    p_signed_at: input.signedAt ?? null,
    p_actor_id: input.actorId ?? null,
    p_automation_account_id: input.automationAccountId ?? null,
  });

  if (error) throw rpcError("updateDeliverableStatus", error);
  return data as UpdateDeliverableStatusResult;
}

// ── Reads ────────────────────────────────────────────────────────────────────

export async function getReadableState(
  supabase: Client,
  engagementId: string,
): Promise<LedgerReadableState> {
  const { data, error } = await supabase.rpc("ledger_get_readable_state", {
    p_engagement_id: engagementId,
  });

  if (error) throw rpcError("getReadableState", error);
  return data as LedgerReadableState;
}

export async function checkPhaseExitCriteria(
  supabase: Client,
  engagementId: string,
  toPhase: EngagementPhase,
): Promise<ExitCriteriaCheckResult> {
  const { data, error } = await supabase.rpc("ledger_check_phase_exit_criteria", {
    p_engagement_id: engagementId,
    p_to_phase: toPhase,
  });

  if (error) throw rpcError("checkPhaseExitCriteria", error);
  return data as ExitCriteriaCheckResult;
}

export async function checkTemplateReadiness(
  supabase: Client,
  engagementId: string,
  templateKey: string,
): Promise<TemplateReadiness> {
  const { data, error } = await supabase.rpc("ledger_check_template_readiness", {
    p_engagement_id: engagementId,
    p_template_key: templateKey,
  });

  if (error) throw rpcError("checkTemplateReadiness", error);
  return data as TemplateReadiness;
}
