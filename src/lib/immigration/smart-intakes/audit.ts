import type { SupabaseClient } from "@supabase/supabase-js";
import type { JsonRecord } from "./types";

type SmartIntakeAuditDb = Pick<SupabaseClient, "from">;

export async function recordSmartIntakeAuditEvent(args: {
  db: SmartIntakeAuditDb;
  tenantId: string;
  matterId: string;
  requestId?: string | null;
  requestGroupId?: string | null;
  submissionId?: string | null;
  renderRunId?: string | null;
  artifactOutputId?: string | null;
  eventKind: string;
  actorId?: string | null;
  actorType: string;
  summary: string;
  payload?: JsonRecord | null;
}) {
  const { error } = await args.db
    .from("immigration_smart_intake_audit_events")
    .insert({
      tenant_id: args.tenantId,
      matter_id: args.matterId,
      request_id: args.requestId ?? null,
      request_group_id: args.requestGroupId ?? null,
      submission_id: args.submissionId ?? null,
      render_run_id: args.renderRunId ?? null,
      artifact_output_id: args.artifactOutputId ?? null,
      event_kind: args.eventKind,
      actor_id: args.actorId ?? null,
      actor_type: args.actorType,
      summary: args.summary,
      payload_json: args.payload ?? {},
    });

  if (error) {
    throw new Error(error.message || "Failed to record Smart Intake audit event.");
  }
}

