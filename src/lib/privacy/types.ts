export type DataSubjectRequestType = "deletion" | "export";
export type DataSubjectRequestStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "failed"
  | "cancelled";

export type DataSubjectRequest = {
  id: string;
  tenantId: string;
  requestType: DataSubjectRequestType;
  subjectEmail: string;
  subjectUserId: string | null;
  status: DataSubjectRequestStatus;
  submittedBy: string | null;
  submittedAt: string;
  startedAt: string | null;
  completedAt: string | null;
  payloadUrl: string | null;
  scanSummary: Record<string, unknown>;
  errorMessage: string | null;
  notes: string | null;
};

export type SubjectScanRow = {
  table: string;
  rowsAffected: number;
  redactedFields?: string[];
  exportedFields?: string[];
};

export type SubjectExportBundle = {
  subjectEmail: string;
  tenantId: string;
  generatedAt: string;
  rows: Record<string, Array<Record<string, unknown>>>;
};

export type SubjectConsent = {
  id: string;
  tenantId: string;
  subjectEmail: string;
  purpose: string;
  granted: boolean;
  grantedAt: string;
  revokedAt: string | null;
  source: string | null;
  metadata: Record<string, unknown>;
};

export type RetentionPolicy = {
  tenantId: string;
  financialDays: number;
  lowRiskDays: number;
  piiRedactAfterDays: number;
};

export const DEFAULT_RETENTION: Omit<RetentionPolicy, "tenantId"> = {
  financialDays: 2555,
  lowRiskDays: 30,
  piiRedactAfterDays: 30,
};
