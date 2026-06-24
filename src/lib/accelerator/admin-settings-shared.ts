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

export const ACCELERATOR_ADMIN_COHORT_OPTIONS = [
  "Spring 2026",
  "Summer 2026",
  "Fall 2026",
  "Winter 2027",
] as const;

export const ACCELERATOR_OPERATOR_LIMIT_OPTIONS = [1, 2, 3, 4, 5] as const;
export const ACCELERATOR_MATCH_CONFIDENCE_OPTIONS = [50, 60, 75, 85] as const;
