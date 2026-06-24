import { ACCELERATOR_WORKSPACE_PAGE_KEYS } from "@/lib/accelerator/workspace-pages";
import { readPortfolioFieldScopeArray } from "@/lib/accelerator/portfolio/field-scopes";
import type {
  AcceleratorNotificationPurposeOverrideRecord,
  AcceleratorTenantFieldScopeMap,
  AcceleratorTenantMemberRole,
  AcceleratorTenantProductOverrideRecord,
  AcceleratorTenantRbacConfig,
} from "./schema";

const ACCELERATOR_NOTIFICATION_PURPOSE_KEYS = [
  "portal_ready",
  "update_request",
  "context_refresh",
  "stale_profile_nudge",
] as const;

const ACCELERATOR_TENANT_MEMBER_ROLES = [
  "owner",
  "admin",
  "editor",
  "viewer",
] as const satisfies readonly AcceleratorTenantMemberRole[];

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return null;
  }

  const items = value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));

  return items.length > 0 ? items : [];
}

function readBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

export function readRbacRecord(value: unknown): AcceleratorTenantRbacConfig | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  const fieldScopeRecord = asRecord(record.fieldScopesByTenantRole);
  const fieldScopesByTenantRole = ACCELERATOR_TENANT_MEMBER_ROLES.reduce<AcceleratorTenantFieldScopeMap>((accumulator, role) => {
    if (!fieldScopeRecord || !Object.prototype.hasOwnProperty.call(fieldScopeRecord, role)) {
      return accumulator;
    }

    accumulator[role] = readPortfolioFieldScopeArray(fieldScopeRecord[role]);
    return accumulator;
  }, {});
  const normalizedFieldScopesByTenantRole = Object.keys(fieldScopesByTenantRole).length > 0
    ? fieldScopesByTenantRole
    : null;

  return {
    superAdminEmails: readStringArray(record.superAdminEmails),
    operatorTenantRoles: readStringArray(record.operatorTenantRoles) as AcceleratorTenantRbacConfig["operatorTenantRoles"],
    portalOwnerParticipantRole: readString(record.portalOwnerParticipantRole) as AcceleratorTenantRbacConfig["portalOwnerParticipantRole"],
    fieldScopesByTenantRole: normalizedFieldScopesByTenantRole,
  };
}

export function mergePageVisibilityOverrides(
  base: AcceleratorTenantProductOverrideRecord["pageVisibilityOverrides"] | null | undefined,
  override: AcceleratorTenantProductOverrideRecord["pageVisibilityOverrides"] | null | undefined,
) {
  const merged = Object.fromEntries(
    ACCELERATOR_WORKSPACE_PAGE_KEYS.flatMap((pageKey) => {
      const value = override?.[pageKey] ?? base?.[pageKey] ?? null;
      return typeof value === "boolean"
        ? [[pageKey, value] as const]
        : [];
    }),
  );

  return Object.keys(merged).length > 0 ? merged : null;
}

export function readPageVisibilityOverrides(value: unknown) {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  const overrides = Object.fromEntries(
    ACCELERATOR_WORKSPACE_PAGE_KEYS.flatMap((pageKey) => {
      const enabled = readBoolean(record[pageKey]);
      return enabled === null
        ? []
        : [[pageKey, enabled] as const];
    }),
  );

  return Object.keys(overrides).length > 0 ? overrides : null;
}

function readNotificationPurposeOverrideRecord(
  value: unknown,
): AcceleratorNotificationPurposeOverrideRecord | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  const override = {
    enabled: readBoolean(record.enabled),
    defaultCadence: readString(record.defaultCadence),
    copyFamily: readString(record.copyFamily),
    requiresOperatorApproval: readBoolean(record.requiresOperatorApproval),
    subjectTemplate: readString(record.subjectTemplate),
    bodyTemplate: readString(record.bodyTemplate),
  } satisfies AcceleratorNotificationPurposeOverrideRecord;

  return Object.values(override).some((entry) => entry !== null) ? override : null;
}

export function mergeNotificationPurposeOverrides(
  base: AcceleratorTenantProductOverrideRecord["notificationPurposeOverrides"] | null | undefined,
  override: AcceleratorTenantProductOverrideRecord["notificationPurposeOverrides"] | null | undefined,
) {
  const merged = Object.fromEntries(
    ACCELERATOR_NOTIFICATION_PURPOSE_KEYS.flatMap((purposeKey) => {
      const baseOverride = base?.[purposeKey] ?? null;
      const overrideRecord = override?.[purposeKey] ?? null;
      if (!baseOverride && !overrideRecord) {
        return [];
      }

      const purposeOverride = {
        enabled: overrideRecord?.enabled ?? baseOverride?.enabled ?? null,
        defaultCadence: overrideRecord?.defaultCadence ?? baseOverride?.defaultCadence ?? null,
        copyFamily: overrideRecord?.copyFamily ?? baseOverride?.copyFamily ?? null,
        requiresOperatorApproval: overrideRecord?.requiresOperatorApproval ?? baseOverride?.requiresOperatorApproval ?? null,
        subjectTemplate: overrideRecord?.subjectTemplate ?? baseOverride?.subjectTemplate ?? null,
        bodyTemplate: overrideRecord?.bodyTemplate ?? baseOverride?.bodyTemplate ?? null,
      } satisfies AcceleratorNotificationPurposeOverrideRecord;

      return Object.values(purposeOverride).some((entry) => entry !== null)
        ? [[purposeKey, purposeOverride] as const]
        : [];
    }),
  );

  return Object.keys(merged).length > 0 ? merged : null;
}

export function readNotificationPurposeOverrides(value: unknown) {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  const overrides = Object.fromEntries(
    ACCELERATOR_NOTIFICATION_PURPOSE_KEYS.flatMap((purposeKey) => {
      const override = readNotificationPurposeOverrideRecord(record[purposeKey]);
      return override ? [[purposeKey, override] as const] : [];
    }),
  );

  return Object.keys(overrides).length > 0 ? overrides : null;
}
