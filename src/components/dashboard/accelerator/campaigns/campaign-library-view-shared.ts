import type { FounderCampaignConsolePreset } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { CampaignWorkspaceUiConfig } from "./campaigns-ui";
import type { FounderCampaignConsoleResponse } from "./types";

export type CampaignLibraryCollectionViewProps = {
  onMenuToggle: (templateKey: string) => void;
  onSelect: (templateKey: string) => void;
  onToggleCampaignEnabled: (templateKey: string, enabled: boolean) => void;
  openMenuTemplateKey: string | null;
  presets: readonly FounderCampaignConsolePreset[];
  result: FounderCampaignConsoleResponse | null;
  selectedTemplateKey: string;
  uiConfig: CampaignWorkspaceUiConfig;
  updatingTemplateKey: string | null;
};
