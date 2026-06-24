/**
 * Registry of tables that contain subject data. Each entry tells the privacy worker
 * how to find a subject's rows, what to redact (deletion), and what to include
 * (export). New tables are added here as discovered — this is the single source
 * of truth for "which tables hold PII".
 *
 * NA-lite scope: only the most-likely-to-contain-PII tables are wired in. Other
 * tables can be added as discovered. The worker iterates this registry.
 */

export type SubjectTableEntry = {
  /** Postgres table name. */
  table: string;
  /** Column that holds the subject's email (lowercased, trimmed). */
  emailColumn: string;
  /** Column that links to a tenant (multi-tenant scoping). */
  tenantColumn: string;
  /**
   * For deletion: the non-foreign-key columns to redact in-place.
   * Other columns are preserved (e.g., financial record IDs).
   */
  redactColumns: string[];
  /** For export: columns to include in the bundle. Defaults to all columns. */
  exportColumns?: string[];
  /**
   * Retention class. "financial" rows are kept for `financialDays` (default 7y);
   * "low_risk" rows are eligible for hard delete after `lowRiskDays` (default 30d).
   */
  retentionClass: "financial" | "low_risk";
};

export const SUBJECT_REGISTRY: SubjectTableEntry[] = [
  {
    table: "tenant_invitations",
    emailColumn: "email",
    tenantColumn: "tenant_id",
    redactColumns: ["email", "metadata"],
    retentionClass: "low_risk",
  },
  {
    table: "tenant_membership_audit_events",
    emailColumn: "subject_email",
    tenantColumn: "tenant_id",
    redactColumns: ["subject_email"],
    retentionClass: "financial",
  },
  {
    table: "subject_consents",
    emailColumn: "subject_email",
    tenantColumn: "tenant_id",
    redactColumns: ["subject_email", "metadata"],
    retentionClass: "low_risk",
  },
];
