import type { SupabaseClient } from "@supabase/supabase-js";
import { isNonArrayRecord } from "@/lib/shared/type-guards";
import { SUBJECT_REGISTRY, type SubjectTableEntry } from "./subject-registry";
import type { SubjectExportBundle, SubjectScanRow } from "./types";

export type ExportRunArgs = {
  db: SupabaseClient;
  tenantId: string;
  subjectEmail: string;
  registry?: SubjectTableEntry[];
};

export type ExportRunResult = {
  bundle: SubjectExportBundle;
  scan: SubjectScanRow[];
};

function mapScanRow(value: unknown): SubjectScanRow {
  const row = isNonArrayRecord(value) ? value : {};
  return {
    table: typeof row.table === "string" ? row.table : "unknown",
    rowsAffected: typeof row.rowsAffected === "number" ? row.rowsAffected : 0,
    exportedFields: Array.isArray(row.exportedFields)
      ? row.exportedFields.filter((field): field is string => typeof field === "string")
      : undefined,
  };
}

function mapBundle(value: unknown, fallbackTenantId: string, fallbackEmail: string): SubjectExportBundle {
  const bundle = isNonArrayRecord(value) ? value : {};
  const rowsRecord = isNonArrayRecord(bundle.rows) ? bundle.rows : {};
  const rows: SubjectExportBundle["rows"] = {};

  for (const [table, tableRows] of Object.entries(rowsRecord)) {
    rows[table] = Array.isArray(tableRows)
      ? tableRows.filter((row): row is Record<string, unknown> => isNonArrayRecord(row))
      : [];
  }

  return {
    subjectEmail: typeof bundle.subjectEmail === "string" ? bundle.subjectEmail : fallbackEmail,
    tenantId: typeof bundle.tenantId === "string" ? bundle.tenantId : fallbackTenantId,
    generatedAt: typeof bundle.generatedAt === "string" ? bundle.generatedAt : new Date().toISOString(),
    rows,
  };
}

async function runSubjectExportViaRpc(args: ExportRunArgs): Promise<ExportRunResult> {
  const { data, error } = await args.db.rpc("privacy_run_subject_export", {
    p_tenant_id: args.tenantId,
    p_subject_email: args.subjectEmail,
  });

  if (error) {
    throw new Error(error.message || "subject export failed");
  }

  const payload = Array.isArray(data) ? data[0] : data;
  if (!isNonArrayRecord(payload)) {
    throw new Error("subject export failed: no payload");
  }

  const lowered = args.subjectEmail.trim().toLowerCase();
  return {
    bundle: mapBundle(payload.bundle, args.tenantId, lowered),
    scan: Array.isArray(payload.scan) ? payload.scan.map(mapScanRow) : [],
  };
}

export async function runSubjectExport(args: ExportRunArgs): Promise<ExportRunResult> {
  if (!args.registry) {
    return runSubjectExportViaRpc(args);
  }

  const registry = args.registry ?? SUBJECT_REGISTRY;
  const scan: SubjectScanRow[] = [];
  const rows: Record<string, Array<Record<string, unknown>>> = {};
  const lowered = args.subjectEmail.trim().toLowerCase();

  for (const entry of registry) {
    const columns = entry.exportColumns?.length ? entry.exportColumns.join(", ") : "*";
    const query = args.db
      .from(entry.table)
      .select(columns)
      .ilike(entry.emailColumn, lowered)
      .eq(entry.tenantColumn, args.tenantId);

    const { data, error } = await query;
    if (error) {
      throw new Error(`subject export failed for ${entry.table}: ${error.message}`);
    }

    const records = Array.isArray(data) ? (data as unknown as Array<Record<string, unknown>>) : [];
    rows[entry.table] = records;
    scan.push({
      table: entry.table,
      rowsAffected: records.length,
      exportedFields: entry.exportColumns,
    });
  }

  const bundle: SubjectExportBundle = {
    subjectEmail: lowered,
    tenantId: args.tenantId,
    generatedAt: new Date().toISOString(),
    rows,
  };

  return { bundle, scan };
}
