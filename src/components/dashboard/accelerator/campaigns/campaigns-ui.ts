export type CampaignWorkspaceUiConfig = {
  badgeLabel: string;
  networkLabel: string;
  presetsUnavailableDescription: string;
  workspaceLabel: string;
};

export const DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG = {
  badgeLabel: "Program",
  networkLabel: "accelerator network",
  presetsUnavailableDescription: "Campaign presets are not configured for this tenant yet.",
  workspaceLabel: "Accelerator workspace",
} satisfies CampaignWorkspaceUiConfig;

export function buildCampaignWorkspaceUiConfig(args: {
  workspaceLabel: string;
}): CampaignWorkspaceUiConfig {
  const workspaceLabel = args.workspaceLabel.trim() || DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG.workspaceLabel;
  return {
    badgeLabel: DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG.badgeLabel,
    networkLabel: `${workspaceLabel} network`,
    presetsUnavailableDescription: DEFAULT_CAMPAIGN_WORKSPACE_UI_CONFIG.presetsUnavailableDescription,
    workspaceLabel,
  };
}
