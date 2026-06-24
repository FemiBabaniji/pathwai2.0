"use client";

import type { ReactNode } from "react";
import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type {
  FounderCampaignConsoleData,
  FounderCampaignConsolePreset,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type {
  FounderNotificationCampaignAudience,
  FounderNotificationCampaignChannel,
  FounderNotificationCampaignPurpose,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type {
  FounderQuestionnaireDefinition,
  FounderQuestionnaireQuestion,
  FounderQuestionnaireQuestionType,
} from "@/lib/accelerator/portfolio";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { CampaignAction } from "./types";

export const QUESTION_TYPE_OPTIONS: Array<{
  label: string;
  value: FounderQuestionnaireQuestionType;
}> = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "single_select", label: "Single select" },
  { value: "multi_select", label: "Multi select" },
];

export const MAPPED_FIELD_OPTIONS = [
  "founderName",
  "founderRole",
  "founderLocation",
  "founderPhone",
  "founderLink",
  "founderEmail",
  "founderBio",
  "startupName",
  "startupStage",
  "revenueStatus",
  "startupOneLiner",
  "startupWebsite",
  "startupBusinessModel",
  "startupIndustries",
  "pitchSummary",
  "strengths",
  "growthAreas",
  "openToSelections",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "qualitiesSought",
  "qualitiesContext",
  "personalDevelopmentGoals",
  "programGoals",
  "programMilestones",
  "scheduleUrl",
] as const satisfies readonly (keyof FounderProfileDraft)[];

export type CampaignConsoleComposerPanelProps = {
  action: CampaignAction;
  activePreset: FounderCampaignConsolePreset | null;
  audience: FounderNotificationCampaignAudience;
  body: string;
  deliveryChannel: FounderNotificationCampaignChannel;
  onActionChange: (value: CampaignAction) => void;
  onAudienceChange: (value: FounderNotificationCampaignAudience) => void;
  onBodyChange: (value: string) => void;
  onDeliveryChannelChange: (value: FounderNotificationCampaignChannel) => void;
  onPurposeChange: (value: FounderNotificationCampaignPurpose) => void;
  onResetTargets: () => void;
  onScheduledAtChange: (value: string) => void;
  onSubjectChange: (value: string) => void;
  onSubmit: () => void;
  onTogglePortal: (portalId: string, checked: boolean) => void;
  portalOptions: FounderCampaignConsoleData["portalOptions"];
  purpose: FounderNotificationCampaignPurpose;
  scheduledAt: string;
  selectedPortalIds: string[];
  statusMessage: string | null;
  subject: string;
  submitting: boolean;
};

export type CampaignConsoleQuestionnaireProps = {
  questionnaire: FounderQuestionnaireDefinition | null;
  onQuestionnaireChange: (value: FounderQuestionnaireDefinition | null) => void;
};

export function humanizeDraftKey(value: string) {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (match) => match.toUpperCase());
}

export function buildQuestionnaireBaseline(current: FounderQuestionnaireDefinition | null): FounderQuestionnaireDefinition {
  return current ?? {
    id: crypto.randomUUID(),
    title: "Founder questionnaire",
    description: null,
    questions: [],
    sections: [],
  };
}

export function buildQuestionTemplate(index: number): FounderQuestionnaireQuestion {
  return {
    id: `question_${index + 1}_${crypto.randomUUID().slice(0, 8)}`,
    label: "",
    helpText: null,
    type: "text",
    required: false,
    options: [],
    saveTarget: {
      kind: "custom_questionnaire_field",
      fieldKey: null,
    },
  };
}

export function buildOptionsTextarea(question: FounderQuestionnaireQuestion) {
  return question.options.map((option) => option.label).join("\n");
}

export function parseOptionsTextarea(value: string) {
  return value
    .split(/\r?\n|[,;]+/g)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((label) => ({
      id: label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || crypto.randomUUID(),
      label,
    }));
}

export function CampaignField(args: {
  children: ReactNode;
  label: string;
}) {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>
        {args.label}
      </span>
      {args.children}
    </label>
  );
}
