import type { FounderCampaignConsolePortalOption } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";

export type AudienceMode = "preset" | "specific";
export type CampaignView = "canvas" | "index";
export type CampaignNodeKey = "action" | "outcome" | "trigger";

export type PortalListItem = Pick<
  FounderCampaignConsolePortalOption,
  "founderEmail" | "founderName" | "portalId" | "portalSlug" | "startupName"
>;
