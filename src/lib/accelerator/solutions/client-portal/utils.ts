import { ACCELERATOR_PORTAL_OBJECT_CLASSES, type AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import { buildPortalBuilderPrimitiveRoutePlan, type PortalBlueprint, type PortalBlueprintKind } from "@/lib/accelerator/portal-builder";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import { ACCELERATOR_CLIENT_PORTAL_OBJECT_CLASS, ACCELERATOR_CLIENT_PORTAL_SOLUTION_TYPE, ACCELERATOR_PORTAL_SOLUTION_TYPES } from "./constants";
import type { ClientPortalSolutionStatus, ClientPortalSolutionValidation, ClientPortalSolutionValidationCheck } from "./types";

export function check(id: string, passed: boolean, summary: string): ClientPortalSolutionValidationCheck {
  return {
    id,
    status: passed ? "pass" : "fail",
    summary,
  };
}

export function emptyValidation(blueprint: PortalBlueprint, checkedAt: string): ClientPortalSolutionValidation {
  return {
    ok: false,
    checkedAt,
    checks: [],
    routePlan: buildPortalBuilderPrimitiveRoutePlan({ blueprint }),
  };
}

export function failedCheckSummary(validation: ClientPortalSolutionValidation) {
  return validation.checks
    .filter((item) => item.status === "fail")
    .map((item) => item.id)
    .join(", ") || "unknown validation failure";
}

export function buildSolutionDesignSessionId(tenantId: string, solutionSlug: string) {
  return `solution_design_${hashAcceleratorPrimitiveValue({ tenantId, solutionSlug }).slice(0, 24)}`;
}

export function normalizeSolutionSlug(value: string) {
  return (value || "client-portal")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72) || "client-portal";
}

export function normalizePortalSolutionType(value: unknown): PortalBlueprintKind {
  return typeof value === "string" && ACCELERATOR_PORTAL_SOLUTION_TYPES.includes(value as PortalBlueprintKind)
    ? value as PortalBlueprintKind
    : ACCELERATOR_CLIENT_PORTAL_SOLUTION_TYPE;
}

export function normalizePortalObjectClass(
  value: unknown,
  solutionType: PortalBlueprintKind,
): AcceleratorPortalObjectClass {
  if (typeof value === "string" && ACCELERATOR_PORTAL_OBJECT_CLASSES.includes(value as AcceleratorPortalObjectClass)) {
    return value as AcceleratorPortalObjectClass;
  }
  if (solutionType === "member_portal") return "member";
  if (solutionType === "network_portal") return "company";
  return ACCELERATOR_CLIENT_PORTAL_OBJECT_CLASS;
}

export function titleFromSlug(value: string) {
  return value
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ") || "Client portal";
}

export function readNonEmptyString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readString(value: unknown) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("Expected non-empty string in client portal solution row.");
  }
  return value;
}

export function readNullableString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function readRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function readNullableRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function readArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function readStatus(value: unknown): ClientPortalSolutionStatus {
  switch (value) {
    case "draft":
    case "validated":
    case "publishing":
    case "published":
    case "instantiated":
    case "failed":
    case "archived":
      return value;
    default:
      throw new Error(`Unknown client portal solution status: ${String(value)}`);
  }
}

export function readStringFromRecord(record: Record<string, unknown> | undefined, key: string) {
  const value = record?.[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function readSupabaseErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "unknown Supabase error";
}
