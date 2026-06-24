import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";

export const ACCELERATOR_DOCUMENT_PORTAL_GROUPS = [
  "pitch_investor",
  "pilot_results",
  "reference",
] as const;

export type AcceleratorDocumentPortalGroup = (typeof ACCELERATOR_DOCUMENT_PORTAL_GROUPS)[number];

export const ACCELERATOR_DOCUMENT_CONTENT_ORIGINS = [
  "upload",
  "external",
] as const;

export type AcceleratorDocumentContentOrigin = (typeof ACCELERATOR_DOCUMENT_CONTENT_ORIGINS)[number];

export const ACCELERATOR_DOCUMENT_SENSITIVITIES = [
  "standard",
  "sensitive",
] as const;

export type AcceleratorDocumentSensitivity = (typeof ACCELERATOR_DOCUMENT_SENSITIVITIES)[number];

export const ACCELERATOR_DOCUMENT_SCAN_STATUSES = [
  "not_required",
  "pending",
  "ready",
  "unsupported",
  "failed",
  "quarantined",
  "malformed",
] as const;

export type AcceleratorDocumentScanStatus = (typeof ACCELERATOR_DOCUMENT_SCAN_STATUSES)[number];

export const ACCELERATOR_DOCUMENT_RETENTION_POLICIES = [
  "standard_portal_document",
  "sensitive_tenant_default",
  "immigration_identity_record",
  "immigration_financial_record",
  "immigration_case_record",
] as const;

export type AcceleratorDocumentRetentionPolicy = (typeof ACCELERATOR_DOCUMENT_RETENTION_POLICIES)[number];

export const ACCELERATOR_DOCUMENT_ACCESS_POLICIES = [
  "portal_link_access",
  "portal_authenticated_access",
  "portal_owner_only",
] as const;

export type AcceleratorDocumentAccessPolicy = (typeof ACCELERATOR_DOCUMENT_ACCESS_POLICIES)[number];

function normalizeText(value: string | null | undefined) {
  return (value ?? "").toLowerCase();
}

export function readAcceleratorDocumentPortalGroup(value: unknown): AcceleratorDocumentPortalGroup | null {
  return typeof value === "string" && ACCELERATOR_DOCUMENT_PORTAL_GROUPS.includes(value as AcceleratorDocumentPortalGroup)
    ? value as AcceleratorDocumentPortalGroup
    : null;
}

export function readAcceleratorDocumentContentOrigin(value: unknown): AcceleratorDocumentContentOrigin | null {
  return typeof value === "string" && ACCELERATOR_DOCUMENT_CONTENT_ORIGINS.includes(value as AcceleratorDocumentContentOrigin)
    ? value as AcceleratorDocumentContentOrigin
    : null;
}

export function readAcceleratorDocumentSensitivity(value: unknown): AcceleratorDocumentSensitivity | null {
  return typeof value === "string" && ACCELERATOR_DOCUMENT_SENSITIVITIES.includes(value as AcceleratorDocumentSensitivity)
    ? value as AcceleratorDocumentSensitivity
    : null;
}

export function readAcceleratorDocumentScanStatus(value: unknown): AcceleratorDocumentScanStatus | null {
  return typeof value === "string" && ACCELERATOR_DOCUMENT_SCAN_STATUSES.includes(value as AcceleratorDocumentScanStatus)
    ? value as AcceleratorDocumentScanStatus
    : null;
}

export function readAcceleratorDocumentRetentionPolicy(value: unknown): AcceleratorDocumentRetentionPolicy | null {
  return typeof value === "string" && ACCELERATOR_DOCUMENT_RETENTION_POLICIES.includes(value as AcceleratorDocumentRetentionPolicy)
    ? value as AcceleratorDocumentRetentionPolicy
    : null;
}

export function readAcceleratorDocumentAccessPolicy(value: unknown): AcceleratorDocumentAccessPolicy | null {
  return typeof value === "string" && ACCELERATOR_DOCUMENT_ACCESS_POLICIES.includes(value as AcceleratorDocumentAccessPolicy)
    ? value as AcceleratorDocumentAccessPolicy
    : null;
}

function isPitchInvestorCandidate(args: {
  label?: string | null;
  description?: string | null;
  href?: string | null;
  kind?: "deck" | "document" | "resource" | "link" | null;
  documentClassification?: FounderDocumentClassification | null;
}) {
  const summary = [
    normalizeText(args.label),
    normalizeText(args.description),
    normalizeText(args.href),
  ].join(" ");

  return args.kind === "deck"
    || args.documentClassification === "pitch_deck"
    || args.documentClassification === "one_pager"
    || summary.includes("pitch")
    || summary.includes("deck")
    || summary.includes("investor")
    || summary.includes("one pager")
    || summary.includes("one-pager");
}

function isPilotResultsCandidate(args: {
  label?: string | null;
  description?: string | null;
  href?: string | null;
  documentClassification?: FounderDocumentClassification | null;
}) {
  const summary = [
    normalizeText(args.label),
    normalizeText(args.description),
    normalizeText(args.href),
  ].join(" ");

  return args.documentClassification === "traction_report"
    || args.documentClassification === "case_study"
    || summary.includes("pilot")
    || summary.includes("results")
    || summary.includes("metrics")
    || summary.includes("report")
    || summary.includes("traction");
}

export function resolveAcceleratorDocumentPortalGroup(args: {
  label?: string | null;
  description?: string | null;
  href?: string | null;
  kind?: "deck" | "document" | "resource" | "link" | null;
  documentClassification?: FounderDocumentClassification | null;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
}) : AcceleratorDocumentPortalGroup {
  if (args.portalGroup) {
    return args.portalGroup;
  }

  if (isPitchInvestorCandidate(args)) {
    return "pitch_investor";
  }

  if (isPilotResultsCandidate(args)) {
    return "pilot_results";
  }

  return "reference";
}
