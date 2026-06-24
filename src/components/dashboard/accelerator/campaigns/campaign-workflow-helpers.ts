import type { FounderCampaignConsolePreset } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { FounderNotificationCampaignChannel } from "@/lib/accelerator/notifications/founder-campaigns";
import type { CampaignWorkspaceUiConfig } from "./campaigns-ui";
import { readWorkflowDefinition } from "./campaign-workflow-definitions";
import type { FounderCampaignConsoleResponse } from "./types";

export function formatCount(value: number, singular: string, plural = `${singular}s`) {
  return `${value.toLocaleString("en-US")} ${value === 1 ? singular : plural}`;
}

export function readDeliveryChannelLabel(channel: FounderNotificationCampaignChannel) {
  if (channel === "discord") return "Discord agent";
  if (channel === "portal") return "In portal only";
  return "Email + portal";
}

export function readAutomationPresetLabel(
  preset: "weekly" | "quarterly" | "readiness_threshold" | "goal_completion" | null,
) {
  switch (preset) {
    case "weekly":
      return "Weekly automation";
    case "quarterly":
      return "Quarterly automation";
    case "readiness_threshold":
      return "Readiness-triggered";
    case "goal_completion":
      return "Goal-completion trigger";
    default:
      return null;
  }
}

export function buildCardStatus(args: {
  preset: FounderCampaignConsolePreset;
  result: FounderCampaignConsoleResponse | null;
}) {
  if (!args.preset.isActive) {
    return { active: false, label: "Inactive" };
  }

  if (
    args.result?.template?.templateKey === args.preset.templateKey
    || (
      !args.result?.template?.templateKey
      && args.result?.campaign.purpose === args.preset.purpose
      && args.preset.templateKey === args.preset.purpose
    )
  ) {
    if (args.result.campaign.status === "scheduled") {
      return { active: true, label: "Scheduled" };
    }

    if (args.result.campaign.status === "sent") {
      return { active: true, label: "Recently sent" };
    }
  }

  const latestRun = args.preset.recentRuns[0] ?? null;
  if (latestRun?.status === "scheduled") {
    return { active: true, label: "Scheduled" };
  }
  if (latestRun?.status === "sent") {
    return { active: true, label: "Recently sent" };
  }
  return { active: true, label: "Active" };
}

export function readCampaignDefinition(args: {
  preset: FounderCampaignConsolePreset;
  uiConfig: CampaignWorkspaceUiConfig;
}) {
  return readWorkflowDefinition(args.preset, args.uiConfig);
}
