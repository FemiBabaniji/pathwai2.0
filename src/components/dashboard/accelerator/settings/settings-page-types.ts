import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { DiscordAgentOperatorSummary } from "@/lib/accelerator/discord-agent/inspector";
import type { AcceleratorPortalIntakeReviewRecord } from "@/lib/accelerator/intake-review";
import type { AcceleratorMentorAssignmentRecommendationRecord } from "@/lib/accelerator/mentor-recommendations";
import type { AcceleratorMentorWorkspaceAccessSummary } from "@/lib/accelerator/mentors";
import type {
  OperatorWorkspaceMentor,
  OperatorWorkspaceMentorAssignment,
} from "@/lib/accelerator/operator-workspace";
import type { MentorAssignmentRecord } from "@/components/dashboard/accelerator/onboarding/mentor-assignment-shared";

export type SettingsTab = "automation" | "discord" | "intake" | "mentors" | "program";

export type AcceleratorAdminFounderRow = {
  portalId: string;
  founderEmail: string | null;
  founderName: string | null;
  stage: string | null;
  startupName: string;
};

export type RequirementKey = keyof AcceleratorAdminSettings["profileRequirements"];

export type SettingsMentor = {
  availability: OperatorWorkspaceMentor["availability"];
  createdAt: string | null;
  email: string | null;
  headline: string | null;
  mentorId: string;
  mentorName: string;
  tenantId: string;
  updatedAt: string | null;
};

export type SettingsAssignment = MentorAssignmentRecord;
export type SettingsMentorAccess = AcceleratorMentorWorkspaceAccessSummary;

export type MentorApiRecord = {
  availability: OperatorWorkspaceMentor["availability"];
  createdAt: string | null;
  email: string | null;
  headline: string | null;
  id: string;
  name: string;
  tenantId: string;
  updatedAt: string | null;
};

export type SettingsPageProps = {
  airtableSummary?: import("@/lib/accelerator/settings/airtable").AcceleratorAirtableSettingsSummary | null;
  defaultAiHighlightColor?: string | null;
  discordInspector?: DiscordAgentOperatorSummary | null;
  discordInspectorPromise?: Promise<DiscordAgentOperatorSummary | null>;
  directoryHref?: string | null;
  gatedFieldsHref?: string | null;
  founders?: readonly AcceleratorAdminFounderRow[];
  initialIntakeReviews?: readonly AcceleratorPortalIntakeReviewRecord[];
  initialMentorAccess?: readonly AcceleratorMentorWorkspaceAccessSummary[];
  initialMentorRecommendations?: readonly AcceleratorMentorAssignmentRecommendationRecord[];
  initialAssignments?: readonly OperatorWorkspaceMentorAssignment[];
  initialMentors?: readonly OperatorWorkspaceMentor[];
  initialSettings?: AcceleratorAdminSettings;
  operatorCanControlReviewDecisions?: boolean;
  pageDataPromise?: Promise<{
    airtableSummary: import("@/lib/accelerator/settings/airtable").AcceleratorAirtableSettingsSummary | null;
    founders: readonly AcceleratorAdminFounderRow[];
    initialAssignments: readonly OperatorWorkspaceMentorAssignment[];
    initialIntakeReviews: readonly AcceleratorPortalIntakeReviewRecord[];
    initialMentorAccess: readonly AcceleratorMentorWorkspaceAccessSummary[];
    initialMentorRecommendations: readonly AcceleratorMentorAssignmentRecommendationRecord[];
    initialMentors: readonly OperatorWorkspaceMentor[];
    initialSettings: AcceleratorAdminSettings;
  }>;
  rolloutHref?: string | null;
  teamHref?: string | null;
  tenantName: string;
  tenantSlug: string;
};
