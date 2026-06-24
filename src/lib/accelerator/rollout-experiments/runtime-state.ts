import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import type {
  OperatorAutomationRequest,
  OperatorAutomationRequestResolutionStatus,
} from "./schema";
import {
  asRecordArray,
  isResolutionStatus,
  normalizeAutomationRequestRow,
  readString,
  type OperatorAutomationRequestRow,
} from "./runtime-shared";

const REQUEST_ROW_SELECT = "id, tenant_id, rule_id, trigger, action, audience, portal_id, target_widget_id, summary, rationale, dedupe_key, experiment_key, status, campaign_id, trigger_count, last_triggered_at, metadata_json, created_at, updated_at";

export async function loadPersistedOperatorAutomationRequests(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_rollout_automation_requests")
    .select(REQUEST_ROW_SELECT)
    .eq("tenant_id", args.tenantId)
    .order("last_triggered_at", { ascending: false });

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_rollout_automation_requests")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_rollout_automation_requests",
        fallback: "empty rollout automation request state",
      });
      return [] as OperatorAutomationRequest[];
    }

    throw new Error(error.message || "Failed to load accelerator rollout automation requests");
  }

  return ((data ?? []) as OperatorAutomationRequestRow[])
    .map((row) => normalizeAutomationRequestRow(row))
    .filter((row): row is OperatorAutomationRequest => Boolean(row));
}

export function buildAutomationLastTriggeredAtByDedupeKey(
  requests: readonly OperatorAutomationRequest[],
) {
  return new Map(
    requests.map((request) => [request.dedupeKey, request.lastTriggeredAt] as const),
  ) as ReadonlyMap<string, string | null>;
}

export async function updateOperatorAutomationRequestStatus(args: {
  db: SupabaseClient;
  tenantId: string;
  requestId: string;
  status: OperatorAutomationRequestResolutionStatus;
  actorUserId?: string | null;
  note?: string | null;
  now?: Date;
}) {
  if (!isResolutionStatus(args.status)) {
    throw new Error("Only acknowledged, completed, or dismissed automation request statuses may be set manually");
  }

  const { data: existingData, error: existingError } = await args.db
    .from("accelerator_rollout_automation_requests")
    .select(REQUEST_ROW_SELECT)
    .eq("tenant_id", args.tenantId)
    .eq("id", args.requestId)
    .maybeSingle();

  if (existingError) {
    throw new Error(existingError.message || "Failed to load accelerator rollout automation request for status update");
  }

  const existing = normalizeAutomationRequestRow((existingData as OperatorAutomationRequestRow | null) ?? null);
  if (!existing) {
    throw new Error("Failed to find accelerator rollout automation request for status update");
  }

  const updatedAt = (args.now ?? new Date()).toISOString();
  const actorUserId = readString(args.actorUserId);
  const note = readString(args.note);
  const operatorResolution = {
    status: args.status,
    previousStatus: existing.status,
    actorUserId,
    note,
    updatedAt,
  };
  const operatorResolutionHistory = [
    ...asRecordArray(existing.metadata.operatorResolutionHistory),
    operatorResolution,
  ];
  const { data, error } = await args.db
    .from("accelerator_rollout_automation_requests")
    .update({
      status: args.status,
      metadata_json: {
        ...existing.metadata,
        operatorResolution,
        operatorResolutionHistory,
      },
    })
    .eq("tenant_id", args.tenantId)
    .eq("id", args.requestId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to update accelerator rollout automation request status");
  }

  const updated = normalizeAutomationRequestRow((data as OperatorAutomationRequestRow | null) ?? null);
  if (!updated) {
    throw new Error("Failed to normalize accelerator rollout automation request after status update");
  }

  return updated;
}
