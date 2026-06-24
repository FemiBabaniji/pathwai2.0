"use client";

import CampaignWorkflowCard from "./CampaignWorkflowCard";
import type { CampaignLibraryCollectionViewProps } from "./campaign-library-view-shared";

export default function CampaignLibraryCardView({
  onMenuToggle,
  onSelect,
  onToggleCampaignEnabled,
  openMenuTemplateKey,
  presets,
  result,
  selectedTemplateKey,
  uiConfig,
  updatingTemplateKey,
}: CampaignLibraryCollectionViewProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {presets.map((preset) => (
        <CampaignWorkflowCard
          key={preset.templateKey}
          menuOpen={openMenuTemplateKey === preset.templateKey}
          onMenuToggle={() => onMenuToggle(preset.templateKey)}
          onSelect={() => onSelect(preset.templateKey)}
          onToggleActive={(enabled) => onToggleCampaignEnabled(preset.templateKey, enabled)}
          preset={preset}
          result={result}
          selected={preset.templateKey === selectedTemplateKey}
          templateUpdating={updatingTemplateKey === preset.templateKey}
          uiConfig={uiConfig}
        />
      ))}
    </div>
  );
}
