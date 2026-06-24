"use client";

import {
  Bell,
  FileText,
  Mail,
  RefreshCcw,
  Sparkles,
  UserRound,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type {
  FounderCampaignConsoleData,
  FounderCampaignConsolePreset,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { FounderNotificationCampaignStatus } from "@/lib/accelerator/notifications/founder-campaigns";
import {
  DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG,
  type CampaignWorkspaceUiConfig,
} from "./campaigns-ui";
import { buildAudienceLabel, humanizeCampaignStatus } from "./format";

export type WorkflowEditorTab = "audience" | "message" | "launch";
export type WorkflowNodeTone = "trigger" | "message" | "outcome";

export type WorkflowDefinition = {
  category: string;
  cardSummary: string;
  goal: string;
  triggerLabel: string;
  messageLabel: string;
  outcomeLabel: string;
  audienceNote: string;
  messageNote: string;
  launchNote: string;
  triggerIcon: LucideIcon;
  outcomeIcon: LucideIcon;
};

export type WorkflowVisual = {
  icon: LucideIcon;
  title: string;
};

export type WorkflowStatusTone = {
  background: string;
  color: string;
  label: string;
};

function escapeCsv(value: string) {
  return `"${value.replace(/"/g, "\"\"")}"`;
}

function buildQuestionnaireWorkflowDefinition(
  preset: FounderCampaignConsolePreset,
): WorkflowDefinition {
  switch (preset.automationPreset) {
    case "weekly":
      return {
        category: "Questionnaire automation",
        cardSummary: "Run this questionnaire weekly, deliver it through the founder portal, and optionally send an email prompt.",
        goal: "Collect lightweight weekly founder signal without mixing the automation into the generic bulk update request.",
        triggerLabel: "Questionnaire runs every week",
        messageLabel: "Choose founder prompt",
        outcomeLabel: "Collect weekly portal responses",
        audienceNote: "This automation targets the founders resolved by the questionnaire-linked campaign card.",
        messageNote: "Every run creates a founder request in the portal. This setting only changes whether founders also get an email prompt.",
        launchNote: "Best for lightweight weekly momentum checks and always-on cohort health signals.",
        triggerIcon: RefreshCcw,
        outcomeIcon: FileText,
      };
    case "quarterly":
      return {
        category: "Questionnaire automation",
        cardSummary: "Run this questionnaire quarterly, deliver it through the founder portal, and optionally send an email prompt.",
        goal: "Collect structured quarterly updates through the founder portal without reusing the generic bulk update pass.",
        triggerLabel: "Questionnaire runs every quarter",
        messageLabel: "Choose founder prompt",
        outcomeLabel: "Collect quarterly portal responses",
        audienceNote: "This automation targets the founders resolved by the questionnaire-linked campaign card.",
        messageNote: "Every run creates a founder request in the portal. This setting only changes whether founders also get an email prompt.",
        launchNote: "Best for cohort milestone reviews, support asks, and structured quarterly check-ins.",
        triggerIcon: RefreshCcw,
        outcomeIcon: FileText,
      };
    case "readiness_threshold":
      return {
        category: "Questionnaire automation",
        cardSummary: "Trigger this questionnaire when a founder crosses the readiness threshold, deliver it through the founder portal, and optionally send an email prompt.",
        goal: "Capture structured follow-up context as soon as a founder becomes ready for the next workflow stage.",
        triggerLabel: "Founder crosses readiness threshold",
        messageLabel: "Choose founder prompt",
        outcomeLabel: "Collect readiness follow-up in the portal",
        audienceNote: "This automation targets the founders resolved by the questionnaire-linked campaign card.",
        messageNote: "Every run creates a founder request in the portal. This setting only changes whether founders also get an email prompt.",
        launchNote: "Best for mentor matching, investor-intro readiness, or other threshold-driven follow-up.",
        triggerIcon: Bell,
        outcomeIcon: Sparkles,
      };
    case "goal_completion":
      return {
        category: "Questionnaire automation",
        cardSummary: "Trigger this questionnaire when a founder completes a tracked goal, deliver it through the founder portal, and optionally send an email prompt.",
        goal: "Capture outcomes, lessons, and next-step context right when a founder completes a meaningful milestone.",
        triggerLabel: "Founder completes a tracked goal",
        messageLabel: "Choose founder prompt",
        outcomeLabel: "Collect post-goal follow-up in the portal",
        audienceNote: "This automation targets the founders resolved by the questionnaire-linked campaign card.",
        messageNote: "Every run creates a founder request in the portal. This setting only changes whether founders also get an email prompt.",
        launchNote: "Best for pilot results, milestone retros, and goal-completion follow-up.",
        triggerIcon: Bell,
        outcomeIcon: Sparkles,
      };
    default:
      return {
        category: "Questionnaire automation",
        cardSummary: "Deliver this questionnaire through the founder portal and optionally send an email prompt.",
        goal: "Collect questionnaire responses through the founder portal request flow without mixing the automation into the generic bulk update pass.",
        triggerLabel: "Questionnaire automation starts",
        messageLabel: "Choose founder prompt",
        outcomeLabel: "Collect portal questionnaire responses",
        audienceNote: "This automation targets the founders resolved by the questionnaire-linked campaign card.",
        messageNote: "Every run creates a founder request in the portal. This setting only changes whether founders also get an email prompt.",
        launchNote: "Use this when the questionnaire itself is the source of truth for the outreach workflow.",
        triggerIcon: Bell,
        outcomeIcon: FileText,
      };
  }
}

export function buildWorkflowExportHref(seed: FounderCampaignConsoleData) {
  const rows = [
    ["Workflow", "Audience", "Target count", "Subject"],
    ...seed.presets.map((preset) => [
      preset.title,
      buildAudienceLabel(preset.audience),
      String(preset.targetCount),
      preset.subject,
    ]),
  ];

  const csv = rows
    .map((row) => row.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
}

export function buildScheduledAtValue(date: string, time: string) {
  if (!date || !time) return null;
  const isoCandidate = new Date(`${date}T${time}`);
  return Number.isNaN(isoCandidate.getTime()) ? null : isoCandidate.toISOString();
}

export function buildCompanyMark(name: string) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  return letters || "FC";
}

export function readWorkflowDefinition(
  preset: FounderCampaignConsolePreset,
  uiConfig: CampaignWorkspaceUiConfig = DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG,
): WorkflowDefinition {
  if (preset.source === "questionnaire_automation") {
    return buildQuestionnaireWorkflowDefinition(preset);
  }

  switch (preset.purpose) {
    case "portal_ready":
      return {
        category: "Readiness",
        cardSummary: "Activate founders whose profile quality is strong enough for warm intros.",
        goal: `Move founders with strong enough profile signal into active network visibility so operators can route warm introductions faster across the ${uiConfig.networkLabel}.`,
        triggerLabel: "Profile becomes network-ready",
        messageLabel: "Send portal-ready founder email",
        outcomeLabel: "Unlock founder visibility for introductions",
        audienceNote: "Best for founders whose profile is now strong enough to be discovered confidently by operators, peers, mentors, and investors.",
        messageNote: `Keep the message short and directional: open the portal, review the profile, and start using it for introductions across the ${uiConfig.networkLabel}.`,
        launchNote: "Launch when the founder is genuinely ready to be surfaced inside the directory without extra manual cleanup from operators.",
        triggerIcon: Bell,
        outcomeIcon: Sparkles,
      };
    case "stale_profile_nudge":
      return {
        category: "Signal recovery",
        cardSummary: "Recover missing profile signal before matching quality slips.",
        goal: "Recover missing founder signal before poor profiles weaken matching quality, operator routing, or mentor support.",
        triggerLabel: "Profile signal drops below threshold",
        messageLabel: "Request missing founder detail",
        outcomeLabel: "Restore matching-quality profile signal",
        audienceNote: "Use when required networking fields are thin enough that the founder becomes difficult to match or support accurately.",
        messageNote: "The email should feel corrective but light: explain that a small refresh improves who can help, find, and route the founder inside the program.",
        launchNote: "This should run before operators spend time on low-context introductions or weak support suggestions.",
        triggerIcon: RefreshCcw,
        outcomeIcon: UsersRound,
      };
    case "context_refresh":
      return {
        category: "Context refresh",
        cardSummary: "Refresh traction, asks, and founder context before it goes stale.",
        goal: "Refresh traction, support asks, and current narrative so the directory reflects what founders need right now, not last month.",
        triggerLabel: "Support context becomes stale",
        messageLabel: "Ask for updated traction and asks",
        outcomeLabel: "Give operators fresher routing context",
        audienceNote: "Best when founders may still be active in the network but their traction story, asks, or introduction targets have aged out.",
        messageNote: "Anchor the note around what changed: traction, positioning, asks, or current milestones. The goal is faster operator action after the refresh.",
        launchNote: "Use this before mentor matching, investor routing, or support programming gets built on stale context.",
        triggerIcon: RefreshCcw,
        outcomeIcon: Users,
      };
    default:
      return {
        category: "Program pulse",
        cardSummary: "Run a cohort-wide refresh pass without manual one-by-one outreach.",
        goal: `Run a broader founder update pass so ${uiConfig.workspaceLabel} can keep cohort-wide context current without requiring manual one-by-one outreach.`,
        triggerLabel: "Operator starts a cohort-wide update pass",
        messageLabel: "Send founder update request",
        outcomeLabel: "Keep the shared founder directory current",
        audienceNote: `Use when ${uiConfig.workspaceLabel} needs a broad refresh sweep across the cohort rather than a narrower signal or readiness intervention.`,
        messageNote: "This message should ask for quick updates that improve introductions, founder discoverability, and operator support without sounding like a heavy form request.",
        launchNote: "Good for term transitions, demo-day prep, or any moment when the whole network context needs to tighten up together.",
        triggerIcon: UsersRound,
        outcomeIcon: FileText,
      };
  }
}

export function readWorkflowVisual(
  preset: FounderCampaignConsolePreset,
): WorkflowVisual {
  if (preset.source === "questionnaire_automation") {
    return { icon: FileText, title: preset.title };
  }

  switch (preset.purpose) {
    case "portal_ready":
      return { icon: Bell, title: "Portal-ready notification" };
    case "stale_profile_nudge":
      return { icon: UserRound, title: "Sparse-profile nudge" };
    case "context_refresh":
      return { icon: RefreshCcw, title: "Context refresh request" };
    default:
      return { icon: FileText, title: "Bulk update request" };
  }
}

export function buildWorkflowNodes(
  preset: FounderCampaignConsolePreset,
) {
  const definition = readWorkflowDefinition(preset);
  return [
    {
      icon: definition.triggerIcon,
      key: "audience" as const,
      label: definition.triggerLabel,
      tone: "trigger" as const,
    },
    {
      icon: Mail,
      key: "message" as const,
      label: definition.messageLabel,
      tone: "message" as const,
    },
    {
      icon: definition.outcomeIcon,
      key: "launch" as const,
      label: definition.outcomeLabel,
      tone: "outcome" as const,
    },
  ];
}

export function readStatusTone(
  status: FounderNotificationCampaignStatus | null,
): WorkflowStatusTone {
  if (!status) {
    return {
      background: "var(--color-amber-soft)",
      color: "var(--color-amber)",
      label: "Draft",
    };
  }

  if (status === "sent") {
    return {
      background: "var(--color-sage-soft)",
      color: "var(--color-sage)",
      label: "Sent",
    };
  }

  if (status === "scheduled") {
    return {
      background: "var(--color-navy-soft)",
      color: "var(--color-navy)",
      label: "Scheduled",
    };
  }

  if (status === "draft") {
    return {
      background: "var(--color-amber-soft)",
      color: "var(--color-amber)",
      label: "Draft",
    };
  }

  return {
    background: "var(--color-powder)",
    color: "var(--color-gravel)",
    label: humanizeCampaignStatus(status),
  };
}
