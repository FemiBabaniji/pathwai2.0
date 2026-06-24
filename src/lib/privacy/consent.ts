import type { SupabaseClient } from "@supabase/supabase-js";
import type { SubjectConsent } from "./types";

export type RecordConsentArgs = {
  db: SupabaseClient;
  tenantId: string;
  subjectEmail: string;
  purpose: string;
  granted: boolean;
  source?: string;
  metadata?: Record<string, unknown>;
};

export async function recordConsent(args: RecordConsentArgs): Promise<SubjectConsent> {
  const lowered = args.subjectEmail.trim().toLowerCase();
  const now = new Date().toISOString();

  const { data, error } = await args.db
    .from("subject_consents")
    .upsert(
      {
        tenant_id: args.tenantId,
        subject_email: lowered,
        purpose: args.purpose,
        granted: args.granted,
        granted_at: args.granted ? now : undefined,
        revoked_at: args.granted ? null : now,
        source: args.source ?? null,
        metadata: args.metadata ?? {},
        updated_at: now,
      },
      { onConflict: "tenant_id,subject_email,purpose" },
    )
    .select(
      "id, tenant_id, subject_email, purpose, granted, granted_at, revoked_at, source, metadata",
    )
    .single();

  if (error || !data) {
    throw new Error(`record consent failed: ${error?.message ?? "no row returned"}`);
  }

  return mapConsent(data as Record<string, unknown>);
}

export type ListConsentsArgs = {
  db: SupabaseClient;
  tenantId: string;
  subjectEmail: string;
};

export async function listSubjectConsents(args: ListConsentsArgs): Promise<SubjectConsent[]> {
  const lowered = args.subjectEmail.trim().toLowerCase();
  const { data, error } = await args.db
    .from("subject_consents")
    .select(
      "id, tenant_id, subject_email, purpose, granted, granted_at, revoked_at, source, metadata",
    )
    .eq("tenant_id", args.tenantId)
    .ilike("subject_email", lowered);

  if (error) {
    throw new Error(`list consents failed: ${error.message}`);
  }

  return Array.isArray(data) ? data.map((row) => mapConsent(row as Record<string, unknown>)) : [];
}

function mapConsent(row: Record<string, unknown>): SubjectConsent {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    subjectEmail: String(row.subject_email),
    purpose: String(row.purpose),
    granted: Boolean(row.granted),
    grantedAt: String(row.granted_at),
    revokedAt: row.revoked_at == null ? null : String(row.revoked_at),
    source: row.source == null ? null : String(row.source),
    metadata: (row.metadata && typeof row.metadata === "object")
      ? (row.metadata as Record<string, unknown>)
      : {},
  };
}
