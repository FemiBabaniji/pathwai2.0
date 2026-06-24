import type { SupabaseClient } from "@supabase/supabase-js";
import { isNonArrayRecord } from "@/lib/shared/type-guards";
import { SUBJECT_REGISTRY, type SubjectTableEntry } from "./subject-registry";
import type { SubjectScanRow } from "./types";

export type DeletionRunArgs = {
  db: SupabaseClient;
  tenantId: string;
  subjectEmail: string;
  registry?: SubjectTableEntry[];
};

export type DeletionResult = {
  scan: SubjectScanRow[];
  totalRowsRedacted: number;
};

const REDACTED_PLACEHOLDER = "[REDACTED]";

function buildRedactPayload(entry: SubjectTableEntry): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const column of entry.redactColumns) {
    payload[column] = column === "metadata" ? {} : REDACTED_PLACEHOLDER;
  }
  return payload;
}

function mapScanRow(value: unknown): SubjectScanRow {
  const row = isNonArrayRecord(value) ? value : {};
  return {
    table: typeof row.table === "string" ? row.table : "unknown",
    rowsAffected: typeof row.rowsAffected === "number" ? row.rowsAffected : 0,
    redactedFields: Array.isArray(row.redactedFields)
      ? row.redactedFields.filter((field): field is string => typeof field === "string")
      : undefined,
  };
}

async function runSubjectDeletionViaRpc(args: DeletionRunArgs): Promise<DeletionResult> {
  const { data, error } = await args.db.rpc("privacy_run_subject_deletion", {
    p_tenant_id: args.tenantId,
    p_subject_email: args.subjectEmail,
  });

  if (error) {
    throw new Error(error.message || "subject deletion failed");
  }

  const payload = Array.isArray(data) ? data[0] : data;
  if (!isNonArrayRecord(payload)) {
    throw new Error("subject deletion failed: no payload");
  }

  const scan = Array.isArray(payload.scan) ? payload.scan.map(mapScanRow) : [];
  return {
    scan,
    totalRowsRedacted: typeof payload.totalRowsRedacted === "number" ? payload.totalRowsRedacted : 0,
  };
}

export async function runSubjectDeletion(args: DeletionRunArgs): Promise<DeletionResult> {
  if (!args.registry) {
    return runSubjectDeletionViaRpc(args);
  }

  const registry = args.registry ?? SUBJECT_REGISTRY;
  const scan: SubjectScanRow[] = [];
  let totalRowsRedacted = 0;
  const lowered = args.subjectEmail.trim().toLowerCase();

  for (const entry of registry) {
    const query = args.db
      .from(entry.table)
      .update(buildRedactPayload(entry), { count: "exact" })
      .ilike(entry.emailColumn, lowered)
      .eq(entry.tenantColumn, args.tenantId);

    const { count, error } = await query;
    if (error) {
      throw new Error(`subject deletion failed for ${entry.table}: ${error.message}`);
    }

    const rowsAffected = typeof count === "number" ? count : 0;
    scan.push({
      table: entry.table,
      rowsAffected,
      redactedFields: entry.redactColumns,
    });
    totalRowsRedacted += rowsAffected;
  }

  return { scan, totalRowsRedacted };
}
