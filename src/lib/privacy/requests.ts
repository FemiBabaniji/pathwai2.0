import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  DataSubjectRequest,
  DataSubjectRequestStatus,
  DataSubjectRequestType,
} from "./types";

export type CreateRequestArgs = {
  db: SupabaseClient;
  tenantId: string;
  requestType: DataSubjectRequestType;
  subjectEmail: string;
  subjectUserId?: string | null;
  submittedBy?: string | null;
  notes?: string;
};

export async function createDataSubjectRequest(args: CreateRequestArgs): Promise<DataSubjectRequest> {
  const lowered = args.subjectEmail.trim().toLowerCase();

  const { data, error } = await args.db
    .from("data_subject_requests")
    .insert({
      tenant_id: args.tenantId,
      request_type: args.requestType,
      subject_email: lowered,
      subject_user_id: args.subjectUserId ?? null,
      submitted_by: args.submittedBy ?? null,
      notes: args.notes ?? null,
    })
    .select(
      "id, tenant_id, request_type, subject_email, subject_user_id, status, submitted_by, submitted_at, started_at, completed_at, payload_url, scan_summary, error_message, notes",
    )
    .single();

  if (error || !data) {
    throw new Error(`create data subject request failed: ${error?.message ?? "no row"}`);
  }

  return mapRequest(data as Record<string, unknown>);
}

export type UpdateRequestArgs = {
  db: SupabaseClient;
  id: string;
  status: DataSubjectRequestStatus;
  payloadUrl?: string | null;
  scanSummary?: Record<string, unknown>;
  errorMessage?: string | null;
};

export async function updateDataSubjectRequest(args: UpdateRequestArgs): Promise<DataSubjectRequest> {
  const update: Record<string, unknown> = {
    status: args.status,
    updated_at: new Date().toISOString(),
  };
  if (args.status === "in_progress") update.started_at = new Date().toISOString();
  if (args.status === "completed" || args.status === "failed" || args.status === "cancelled") {
    update.completed_at = new Date().toISOString();
  }
  if (args.payloadUrl !== undefined) update.payload_url = args.payloadUrl;
  if (args.scanSummary !== undefined) update.scan_summary = args.scanSummary;
  if (args.errorMessage !== undefined) update.error_message = args.errorMessage;

  const { data, error } = await args.db
    .from("data_subject_requests")
    .update(update)
    .eq("id", args.id)
    .select(
      "id, tenant_id, request_type, subject_email, subject_user_id, status, submitted_by, submitted_at, started_at, completed_at, payload_url, scan_summary, error_message, notes",
    )
    .single();

  if (error || !data) {
    throw new Error(`update data subject request failed: ${error?.message ?? "no row"}`);
  }

  return mapRequest(data as Record<string, unknown>);
}

export type ListRequestsArgs = {
  db: SupabaseClient;
  tenantId: string;
  status?: DataSubjectRequestStatus;
  limit?: number;
};

export async function listDataSubjectRequests(args: ListRequestsArgs): Promise<DataSubjectRequest[]> {
  let query = args.db
    .from("data_subject_requests")
    .select(
      "id, tenant_id, request_type, subject_email, subject_user_id, status, submitted_by, submitted_at, started_at, completed_at, payload_url, scan_summary, error_message, notes",
    )
    .eq("tenant_id", args.tenantId)
    .order("submitted_at", { ascending: false });

  if (args.status) {
    query = query.eq("status", args.status);
  }
  if (args.limit) {
    query = query.limit(args.limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`list data subject requests failed: ${error.message}`);
  }

  return Array.isArray(data) ? data.map((row) => mapRequest(row as Record<string, unknown>)) : [];
}

function mapRequest(row: Record<string, unknown>): DataSubjectRequest {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    requestType: row.request_type as DataSubjectRequestType,
    subjectEmail: String(row.subject_email),
    subjectUserId: row.subject_user_id == null ? null : String(row.subject_user_id),
    status: row.status as DataSubjectRequestStatus,
    submittedBy: row.submitted_by == null ? null : String(row.submitted_by),
    submittedAt: String(row.submitted_at),
    startedAt: row.started_at == null ? null : String(row.started_at),
    completedAt: row.completed_at == null ? null : String(row.completed_at),
    payloadUrl: row.payload_url == null ? null : String(row.payload_url),
    scanSummary: (row.scan_summary && typeof row.scan_summary === "object")
      ? (row.scan_summary as Record<string, unknown>)
      : {},
    errorMessage: row.error_message == null ? null : String(row.error_message),
    notes: row.notes == null ? null : String(row.notes),
  };
}
