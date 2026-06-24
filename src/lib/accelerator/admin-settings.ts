import type { SupabaseClient } from "@supabase/supabase-js";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import {
  buildAcceleratorTenantAdminSettingsCacheTag,
  readThroughNextDataCache,
} from "@/lib/server/next-data-cache";
import { canonicalizeAcceleratorTenantProductContainer } from "./productization";
import { normalizeAcceleratorAiHighlightColor } from "./ai-highlight";
import { isAcceleratorPortalApprovedForVisibility } from "./intake-review";
import { isLowSignalTenantPortfolioIndexRecord } from "./tenant-controller/capability-helpers";
import type { TenantPortfolioIndexRecord } from "./tenant-controller/schema";

export type AcceleratorProfileRequirementLevel = "required" | "optional";

export type AcceleratorAdminSettings = {
  programName: string;
  cohortLabel: string;
  directoryVisibility: boolean;
  allowPublicProfiles: boolean;
  reviewBeforePublish: boolean;
  matchingEnabled: boolean;
  profileRequirements: {
    founderIdentity: AcceleratorProfileRequirementLevel;
    founderSnapshot: AcceleratorProfileRequirementLevel;
    ventureSummary: AcceleratorProfileRequirementLevel;
    documents: AcceleratorProfileRequirementLevel;
    links: AcceleratorProfileRequirementLevel;
    tractionMetrics: AcceleratorProfileRequirementLevel;
  };
  completionThreshold: number;
  promptSparseProfiles: boolean;
  roleLimits: {
    profileReviewers: number;
    mentorManagers: number;
    assignmentManagers: number;
  };
  notifications: {
    mentorInvitationEmails: boolean;
    founderReminders: boolean;
    assignmentNotifications: boolean;
  };
  automation: {
    matchingSuggestions: boolean;
    autoAssignNewMembers: boolean;
    minimumMatchConfidence: number;
  };
  branding: {
    aiHighlightColor: string | null;
  };
  onboarding: {
    compactIntakeCompletedAt: string | null;
  };
};

export type AcceleratorAdminIntakeValues = {
  fullName: string;
  phone: string;
  programName: string;
  cohortLabel: string;
  reviewBeforePublish: boolean;
  autoAssignNewMembers: boolean;
};

export type AcceleratorAdminIntakeErrors = Partial<Record<keyof AcceleratorAdminIntakeValues, string>>;
export type AcceleratorProfileRequirementKey = keyof AcceleratorAdminSettings["profileRequirements"];

type TenantSettingsRow = {
  name?: string | null;
  settings?: unknown;
};

type AcceleratorAdminOnboardingUserDraft = Pick<AcceleratorAdminIntakeValues, "fullName" | "phone">;
type AcceleratorAdminOnboardingTenantDraft = Pick<
  AcceleratorAdminIntakeValues,
  "programName" | "cohortLabel" | "reviewBeforePublish" | "autoAssignNewMembers"
>;

const USER_DRAFT_KEY = "acceleratorAdminOnboardingDraft";
const TENANT_DRAFT_KEY = "acceleratorAdminOnboardingDraft";

export const ACCELERATOR_ADMIN_COHORT_OPTIONS = [
  "Spring 2026",
  "Summer 2026",
  "Fall 2026",
  "Winter 2027",
] as const;

export const ACCELERATOR_OPERATOR_LIMIT_OPTIONS = [1, 2, 3, 4, 5] as const;
export const ACCELERATOR_MATCH_CONFIDENCE_OPTIONS = [50, 60, 75, 85] as const;

const ACCELERATOR_PROFILE_REQUIREMENT_KEYS: readonly AcceleratorProfileRequirementKey[] = [
  "founderIdentity",
  "founderSnapshot",
  "ventureSummary",
  "documents",
  "links",
  "tractionMetrics",
] as const;
const FOUNDER_MATCH_PROFILE_REQUIREMENT_KEYS: readonly AcceleratorProfileRequirementKey[] = [
  "founderIdentity",
  "founderSnapshot",
  "ventureSummary",
] as const;
const ACCELERATOR_ADMIN_SETTINGS_REVALIDATE_SECONDS = 5 * 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function readBooleanOrNull(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

function clampInteger(value: unknown, fallback: number, minimum: number, maximum: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(maximum, Math.max(minimum, Math.round(value)));
}

function normalizeConfidencePercent(value: unknown, fallback: number) {
  return clampInteger(value, fallback, 0, 100);
}

function readRequirementLevel(
  value: unknown,
  fallback: AcceleratorProfileRequirementLevel,
): AcceleratorProfileRequirementLevel {
  return value === "optional" ? "optional" : fallback;
}

export function buildDefaultAcceleratorAdminSettings(
  tenantName: string,
): AcceleratorAdminSettings {
  return {
    programName: tenantName,
    cohortLabel: "Summer 2026",
    directoryVisibility: true,
    allowPublicProfiles: true,
    reviewBeforePublish: true,
    matchingEnabled: true,
    profileRequirements: {
      founderIdentity: "required",
      founderSnapshot: "required",
      ventureSummary: "required",
      documents: "required",
      links: "required",
      tractionMetrics: "optional",
    },
    completionThreshold: 80,
    promptSparseProfiles: true,
    roleLimits: {
      profileReviewers: 3,
      mentorManagers: 2,
      assignmentManagers: 2,
    },
    notifications: {
      mentorInvitationEmails: true,
      founderReminders: true,
      assignmentNotifications: true,
    },
    automation: {
      matchingSuggestions: true,
      autoAssignNewMembers: false,
      minimumMatchConfidence: 75,
    },
    branding: {
      aiHighlightColor: null,
    },
    onboarding: {
      compactIntakeCompletedAt: null,
    },
  };
}

export function normalizeAcceleratorAdminSettings(
  value: unknown,
  tenantName: string,
): AcceleratorAdminSettings {
  const defaults = buildDefaultAcceleratorAdminSettings(tenantName);
  const root = isRecord(value) ? value : {};
  const requirements = isRecord(root.profileRequirements)
    ? root.profileRequirements
    : {};
  const roleLimits = isRecord(root.roleLimits) ? root.roleLimits : {};
  const notifications = isRecord(root.notifications) ? root.notifications : {};
  const automation = isRecord(root.automation) ? root.automation : {};
  const branding = isRecord(root.branding) ? root.branding : {};
  const onboarding = isRecord(root.onboarding) ? root.onboarding : {};

  return {
    programName: readString(root.programName) ?? defaults.programName,
    cohortLabel: readString(root.cohortLabel) ?? defaults.cohortLabel,
    directoryVisibility: readBoolean(root.directoryVisibility, defaults.directoryVisibility),
    allowPublicProfiles: readBoolean(root.allowPublicProfiles, defaults.allowPublicProfiles),
    reviewBeforePublish: readBoolean(root.reviewBeforePublish, defaults.reviewBeforePublish),
    matchingEnabled: readBoolean(root.matchingEnabled, defaults.matchingEnabled),
    profileRequirements: {
      founderIdentity: readRequirementLevel(requirements.founderIdentity, defaults.profileRequirements.founderIdentity),
      founderSnapshot: readRequirementLevel(requirements.founderSnapshot, defaults.profileRequirements.founderSnapshot),
      ventureSummary: readRequirementLevel(requirements.ventureSummary, defaults.profileRequirements.ventureSummary),
      documents: readRequirementLevel(requirements.documents, defaults.profileRequirements.documents),
      links: readRequirementLevel(requirements.links, defaults.profileRequirements.links),
      tractionMetrics: readRequirementLevel(requirements.tractionMetrics, defaults.profileRequirements.tractionMetrics),
    },
    completionThreshold: clampInteger(root.completionThreshold, defaults.completionThreshold, 50, 100),
    promptSparseProfiles: readBoolean(root.promptSparseProfiles, defaults.promptSparseProfiles),
    roleLimits: {
      profileReviewers: clampInteger(roleLimits.profileReviewers, defaults.roleLimits.profileReviewers, 1, 5),
      mentorManagers: clampInteger(roleLimits.mentorManagers, defaults.roleLimits.mentorManagers, 1, 5),
      assignmentManagers: clampInteger(roleLimits.assignmentManagers, defaults.roleLimits.assignmentManagers, 1, 5),
    },
    notifications: {
      mentorInvitationEmails: readBoolean(
        notifications.mentorInvitationEmails,
        defaults.notifications.mentorInvitationEmails,
      ),
      founderReminders: readBoolean(
        notifications.founderReminders,
        defaults.notifications.founderReminders,
      ),
      assignmentNotifications: readBoolean(
        notifications.assignmentNotifications,
        defaults.notifications.assignmentNotifications,
      ),
    },
    automation: {
      matchingSuggestions: readBoolean(
        automation.matchingSuggestions,
        defaults.automation.matchingSuggestions,
      ),
      autoAssignNewMembers: readBoolean(
        automation.autoAssignNewMembers,
        defaults.automation.autoAssignNewMembers,
      ),
      minimumMatchConfidence: clampInteger(
        automation.minimumMatchConfidence,
        defaults.automation.minimumMatchConfidence,
        50,
        95,
      ),
    },
    branding: {
      aiHighlightColor: normalizeAcceleratorAiHighlightColor(branding.aiHighlightColor),
    },
    onboarding: {
      compactIntakeCompletedAt: readString(onboarding.compactIntakeCompletedAt),
    },
  };
}

export function readAcceleratorAdminSettings(
  tenantSettings: unknown,
  tenantName: string,
): AcceleratorAdminSettings {
  const root = isRecord(tenantSettings) ? tenantSettings : {};
  return normalizeAcceleratorAdminSettings(root.acceleratorAdmin, tenantName);
}

export async function loadAcceleratorAdminSettingsForTenant(args: {
  db: SupabaseClient;
  tenantId: string;
  tenantName: string;
}) {
  return readThroughNextDataCache({
    keyParts: ["accelerator-admin-settings", args.tenantId],
    revalidate: ACCELERATOR_ADMIN_SETTINGS_REVALIDATE_SECONDS,
    tags: [buildAcceleratorTenantAdminSettingsCacheTag(args.tenantId)],
    load: async () => {
      const db = getTenantCrudDb() ?? args.db;
      const { data, error } = await db
        .from("tenants")
        .select("name, settings")
        .eq("id", args.tenantId)
        .maybeSingle();

      if (error) {
        console.error("[accelerator-admin-settings] failed to load tenant settings", {
          tenantId: args.tenantId,
          error: error.message,
        });
        return buildDefaultAcceleratorAdminSettings(args.tenantName);
      }

      const row = (data ?? null) as TenantSettingsRow | null;
      return readAcceleratorAdminSettings(
        row?.settings,
        row?.name ?? args.tenantName,
      );
    },
  });
}

export function writeAcceleratorAdminSettings(
  tenantSettings: unknown,
  settings: AcceleratorAdminSettings,
) {
  const root = isRecord(tenantSettings) ? { ...tenantSettings } : {};
  root.acceleratorAdmin = settings;
  return canonicalizeAcceleratorTenantProductContainer(root).value;
}

function hasPublicProfileLinks(record: TenantPortfolioIndexRecord) {
  return record.links.some((link) => (
    link.kind === "founder"
    || link.kind === "website"
    || link.kind === "demo"
  ));
}

function hasFounderIdentitySignals(record: TenantPortfolioIndexRecord) {
  return Boolean(
    readString(record.founderName)
    && (
      readString(record.founderRole)
      || readString(record.founderLocation)
      || hasPublicProfileLinks(record)
    ),
  );
}

function hasFounderSnapshotSignals(record: TenantPortfolioIndexRecord) {
  return Boolean(
    readString(record.founderBio)
    || record.strengths.length > 0
    || record.growthAreas.length > 0,
  );
}

function hasVentureSummarySignals(record: TenantPortfolioIndexRecord) {
  return Boolean(
    readString(record.startupName)
    && (
      readString(record.headline)
      || record.industries.length > 0
    )
    && (
      readString(record.stage)
      || record.goals.length > 0
      || record.supportAreas.length > 0
    ),
  );
}

function hasDocumentSignals(record: TenantPortfolioIndexRecord) {
  return Boolean(record.rawDataPack?.documents.deck)
    || (record.rawDataPack?.documents.resources.length ?? 0) > 0;
}

function hasTractionMetricSignals(record: TenantPortfolioIndexRecord) {
  return (record.rawDataPack?.traction.metrics.length ?? 0) > 0
    || Boolean(
      readString(record.revenueStatus)
      || readString(record.rawDataPack?.traction.revenueStatus)
      || readString(record.rawDataPack?.startup.externalFunding),
    );
}

function isAcceleratorProfileRequirementSatisfied(args: {
  record: TenantPortfolioIndexRecord;
  requirement: AcceleratorProfileRequirementKey;
}) {
  switch (args.requirement) {
    case "founderIdentity":
      return hasFounderIdentitySignals(args.record);
    case "founderSnapshot":
      return hasFounderSnapshotSignals(args.record);
    case "ventureSummary":
      return hasVentureSummarySignals(args.record);
    case "documents":
      return hasDocumentSignals(args.record);
    case "links":
      return hasPublicProfileLinks(args.record);
    case "tractionMetrics":
      return hasTractionMetricSignals(args.record);
    default:
      return false;
  }
}

export function listAcceleratorRecordMissingProfileRequirements(
  record: TenantPortfolioIndexRecord,
  settings: AcceleratorAdminSettings,
) {
  return ACCELERATOR_PROFILE_REQUIREMENT_KEYS.filter((requirement) => (
    settings.profileRequirements[requirement] === "required"
    && !isAcceleratorProfileRequirementSatisfied({
      record,
      requirement,
    })
  ));
}

export function listAcceleratorRecordMissingFounderMatchRequirements(
  record: TenantPortfolioIndexRecord,
  settings: AcceleratorAdminSettings,
) {
  return FOUNDER_MATCH_PROFILE_REQUIREMENT_KEYS.filter((requirement) => (
    settings.profileRequirements[requirement] === "required"
    && !isAcceleratorProfileRequirementSatisfied({
      record,
      requirement,
    })
  ));
}

export function passesAcceleratorCompletionThreshold(
  record: TenantPortfolioIndexRecord,
  settings: AcceleratorAdminSettings,
) {
  return typeof record.readinessScore !== "number"
    || record.readinessScore >= settings.completionThreshold;
}

export function isAcceleratorRecordMatchEligible(
  record: TenantPortfolioIndexRecord,
  settings: AcceleratorAdminSettings,
) {
  return isAcceleratorPortalApprovedForVisibility({
    settings,
    intakeReviewStatus: record.intakeReviewStatus ?? null,
  })
    && passesAcceleratorCompletionThreshold(record, settings)
    && listAcceleratorRecordMissingProfileRequirements(record, settings).length === 0;
}

export function isAcceleratorRecordFounderMatchEligible(
  record: TenantPortfolioIndexRecord,
  settings: AcceleratorAdminSettings,
) {
  return isAcceleratorPortalApprovedForVisibility({
    settings,
    intakeReviewStatus: record.intakeReviewStatus ?? null,
  })
    && passesAcceleratorCompletionThreshold(record, settings)
    && listAcceleratorRecordMissingFounderMatchRequirements(record, settings).length === 0;
}

export function filterMatchableAcceleratorRecords<T extends TenantPortfolioIndexRecord>(
  records: readonly T[],
  settings: AcceleratorAdminSettings,
) {
  return records.filter((record) => isAcceleratorRecordMatchEligible(record, settings));
}

export function filterFounderMatchableAcceleratorRecords<T extends TenantPortfolioIndexRecord>(
  records: readonly T[],
  settings: AcceleratorAdminSettings,
) {
  return records.filter((record) => isAcceleratorRecordFounderMatchEligible(record, settings));
}

export function shouldPromptFounderToFillSparseAcceleratorProfile(
  record: TenantPortfolioIndexRecord,
  settings: AcceleratorAdminSettings,
) {
  return settings.promptSparseProfiles && isLowSignalTenantPortfolioIndexRecord(record);
}

export function filterFounderMatchEdgesByAcceleratorAdminSettings<T extends { confidence?: number | null }>(
  edges: readonly T[],
  settings: AcceleratorAdminSettings,
) {
  if (!settings.automation.matchingSuggestions) {
    return [];
  }

  const minimumConfidencePercent = normalizeConfidencePercent(
    settings.automation.minimumMatchConfidence,
    0,
  );

  return edges.filter((edge) => (
    ((edge.confidence ?? 0) * 100) >= minimumConfidencePercent
  ));
}

export function filterMentorMatchEdgesByAcceleratorAdminSettings<T extends { confidence?: number | null }>(
  edges: readonly T[],
  settings: AcceleratorAdminSettings,
) {
  if (!settings.matchingEnabled) {
    return [];
  }

  const minimumConfidencePercent = normalizeConfidencePercent(
    settings.automation.minimumMatchConfidence,
    0,
  );

  return edges.filter((edge) => (
    ((edge.confidence ?? 0) * 100) >= minimumConfidencePercent
  ));
}

export function filterAcceleratorRecommendationsByAdminSettings<T extends {
  capability: string;
  confidence?: number | null;
}>(
  recommendations: readonly T[],
  settings: AcceleratorAdminSettings,
) {
  const minimumConfidencePercent = normalizeConfidencePercent(
    settings.automation.minimumMatchConfidence,
    0,
  );

  return recommendations.filter((recommendation) => {
    if (recommendation.capability === "founder_matching" && !settings.automation.matchingSuggestions) {
      return false;
    }

    if (recommendation.capability === "mentor_matching" && !settings.matchingEnabled) {
      return false;
    }

    if (
      (recommendation.capability === "founder_matching" || recommendation.capability === "mentor_matching")
      && ((recommendation.confidence ?? 0) * 100) < minimumConfidencePercent
    ) {
      return false;
    }

    return true;
  });
}

function deriveFallbackNameFromEmail(value: string | null | undefined) {
  const localPart = typeof value === "string" ? value.split("@")[0] ?? "" : "";
  return localPart
    .split(/[._-]+/g)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");
}

function readUserDraft(value: unknown): AcceleratorAdminOnboardingUserDraft {
  const root = isRecord(value) ? value : {};
  return {
    fullName: readString(root.fullName) ?? "",
    phone: readString(root.phone) ?? "",
  };
}

function readTenantDraft(value: unknown): AcceleratorAdminOnboardingTenantDraft {
  const root = isRecord(value) ? value : {};
  return {
    programName: readString(root.programName) ?? "",
    cohortLabel: readString(root.cohortLabel) ?? "",
    reviewBeforePublish: readBoolean(root.reviewBeforePublish, true),
    autoAssignNewMembers: readBoolean(root.autoAssignNewMembers, false),
  };
}

export function hasCompletedAcceleratorAdminIntake(
  tenantSettings: unknown,
  tenantName: string,
) {
  return Boolean(readAcceleratorAdminSettings(tenantSettings, tenantName).onboarding.compactIntakeCompletedAt);
}

export function buildAcceleratorAdminIntakeValues(args: {
  onboardingMetadata: unknown;
  tenantName: string;
  tenantSettings: unknown;
  userEmail?: string | null;
  userMetadata: unknown;
}) {
  const settings = readAcceleratorAdminSettings(args.tenantSettings, args.tenantName);
  const userRoot = isRecord(args.userMetadata) ? args.userMetadata : {};
  const metadataRoot = isRecord(args.onboardingMetadata) ? args.onboardingMetadata : {};
  const userDraft = readUserDraft(userRoot[USER_DRAFT_KEY]);
  const tenantDraft = readTenantDraft(metadataRoot[TENANT_DRAFT_KEY]);

  return {
    completedAt: settings.onboarding.compactIntakeCompletedAt,
    values: {
      fullName:
        userDraft.fullName
        || readString(userRoot.full_name)
        || readString(userRoot.name)
        || deriveFallbackNameFromEmail(args.userEmail)
        || "",
      phone: userDraft.phone || readString(userRoot.phone) || "",
      programName: tenantDraft.programName || settings.programName,
      cohortLabel: tenantDraft.cohortLabel || settings.cohortLabel,
      reviewBeforePublish:
        readBooleanOrNull((metadataRoot[TENANT_DRAFT_KEY] as Record<string, unknown> | undefined)?.reviewBeforePublish)
        ?? settings.reviewBeforePublish,
      autoAssignNewMembers:
        readBooleanOrNull((metadataRoot[TENANT_DRAFT_KEY] as Record<string, unknown> | undefined)?.autoAssignNewMembers)
        ?? settings.automation.autoAssignNewMembers,
    } satisfies AcceleratorAdminIntakeValues,
  };
}

export function writeAcceleratorAdminOnboardingUserDraft(
  userMetadata: unknown,
  values: Pick<AcceleratorAdminIntakeValues, "fullName" | "phone">,
) {
  const root = isRecord(userMetadata) ? { ...userMetadata } : {};
  root[USER_DRAFT_KEY] = {
    fullName: values.fullName,
    phone: values.phone,
  } satisfies AcceleratorAdminOnboardingUserDraft;
  return root;
}

export function clearAcceleratorAdminOnboardingUserDraft(userMetadata: unknown) {
  const root = isRecord(userMetadata) ? { ...userMetadata } : {};
  delete root[USER_DRAFT_KEY];
  return root;
}

export function writeAcceleratorAdminOnboardingTenantDraft(
  onboardingMetadata: unknown,
  values: Pick<
    AcceleratorAdminIntakeValues,
    "programName" | "cohortLabel" | "reviewBeforePublish" | "autoAssignNewMembers"
  >,
) {
  const root = isRecord(onboardingMetadata) ? { ...onboardingMetadata } : {};
  root[TENANT_DRAFT_KEY] = {
    programName: values.programName,
    cohortLabel: values.cohortLabel,
    reviewBeforePublish: values.reviewBeforePublish,
    autoAssignNewMembers: values.autoAssignNewMembers,
  } satisfies AcceleratorAdminOnboardingTenantDraft;
  return root;
}

export function clearAcceleratorAdminOnboardingTenantDraft(onboardingMetadata: unknown) {
  const root = isRecord(onboardingMetadata) ? { ...onboardingMetadata } : {};
  delete root[TENANT_DRAFT_KEY];
  return root;
}

export function writeAcceleratorAdminUserProfile(
  userMetadata: unknown,
  values: Pick<AcceleratorAdminIntakeValues, "fullName" | "phone">,
) {
  const root = clearAcceleratorAdminOnboardingUserDraft(userMetadata);
  root.full_name = values.fullName.trim();

  if (values.phone.trim().length > 0) {
    root.phone = values.phone.trim();
  } else {
    delete root.phone;
  }

  return root;
}

export function applyAcceleratorAdminIntakeToSettings(args: {
  completedAt: string;
  tenantName: string;
  tenantSettings: unknown;
  values: Pick<
    AcceleratorAdminIntakeValues,
    "programName" | "cohortLabel" | "reviewBeforePublish" | "autoAssignNewMembers"
  >;
}) {
  const settings = readAcceleratorAdminSettings(args.tenantSettings, args.tenantName);

  settings.programName = args.values.programName.trim();
  settings.cohortLabel = args.values.cohortLabel.trim();
  settings.reviewBeforePublish = args.values.reviewBeforePublish;
  settings.automation.autoAssignNewMembers = args.values.autoAssignNewMembers;
  settings.onboarding.compactIntakeCompletedAt = args.completedAt;

  return settings;
}

export function validateAcceleratorAdminIntake(
  values: AcceleratorAdminIntakeValues,
): AcceleratorAdminIntakeErrors {
  const errors: AcceleratorAdminIntakeErrors = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = "Enter the admin name that should appear in the workspace.";
  }

  const phoneDigits = values.phone.replace(/\D/g, "");
  if (values.phone.trim().length > 0 && phoneDigits.length < 7) {
    errors.phone = "Enter a complete phone number or leave this blank.";
  }

  if (values.programName.trim().length < 2) {
    errors.programName = "Enter the program name founders will recognize.";
  }

  if (values.cohortLabel.trim().length < 2) {
    errors.cohortLabel = "Enter the cohort label for this intake cycle.";
  }

  return errors;
}
