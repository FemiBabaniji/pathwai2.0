import type {
  FounderCampaignConsolePreset,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { CampaignStudioInitialDraft } from "./useCampaignStudioState";
import type { PortalListItem } from "./campaign-workflow-types";

export function toPortalListItems(
  records: readonly {
    founderEmail: string | null;
    founderName: string | null;
    portalId: string;
    portalSlug: string;
    startupName: string;
  }[],
): PortalListItem[] {
  return records.map((record) => ({
    founderEmail: record.founderEmail,
    founderName: record.founderName,
    portalId: record.portalId,
    portalSlug: record.portalSlug,
    startupName: record.startupName,
  }));
}

export function clonePreset(preset: FounderCampaignConsolePreset): FounderCampaignConsolePreset {
  return {
    ...preset,
    supportedDeliveryChannels: [...preset.supportedDeliveryChannels],
    targetPortalIds: [...preset.targetPortalIds],
    previewTargets: [...preset.previewTargets],
    recentRuns: [...preset.recentRuns],
  };
}

export function resolveInitialTemplateKey(args: {
  defaultPreset: FounderCampaignConsolePreset | null;
  initialDraft?: CampaignStudioInitialDraft | null;
  presets: readonly FounderCampaignConsolePreset[];
}) {
  if (args.initialDraft?.templateKey) {
    const matchingPreset = args.presets.find((preset) => preset.templateKey === args.initialDraft?.templateKey);
    if (matchingPreset) {
      return matchingPreset.templateKey;
    }
  }

  if (args.initialDraft?.purpose) {
    const matchingPreset = args.presets.find((preset) => preset.purpose === args.initialDraft?.purpose);
    if (matchingPreset) {
      return matchingPreset.templateKey;
    }
  }

  return args.defaultPreset?.templateKey ?? "portal_ready";
}
