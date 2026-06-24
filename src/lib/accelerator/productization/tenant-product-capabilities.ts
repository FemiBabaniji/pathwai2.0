import { getAcceleratorIntakeMappingProfile } from "./intake-mapping-profiles";
import { getAcceleratorNotificationPreset } from "./notification-presets";
import type {
  AcceleratorNotificationPreset,
  AcceleratorNotificationPurposeKey,
  ResolvedAcceleratorTenantProductConfig,
} from "./schema";
import { getAcceleratorSourceMappingProfile } from "./source-mapping-profiles";
import {
  applyAcceleratorTerminologyRecord,
  applyAcceleratorTerminologyText,
  resolveAcceleratorTerminologyProfileFromConfig,
} from "./terminology-profiles";

const ACCELERATOR_NOTIFICATION_PURPOSE_KEYS = [
  "portal_ready",
  "update_request",
  "context_refresh",
  "stale_profile_nudge",
] as const;

export function resolveAcceleratorIntakeMappingProfileFromConfig(
  config: ResolvedAcceleratorTenantProductConfig,
) {
  const profile = getAcceleratorIntakeMappingProfile(config.intakeMappingProfileKey);
  if (!profile) {
    throw new Error(`Accelerator intake mapping profile is not configured: ${config.intakeMappingProfileKey}`);
  }

  const terminologyProfile = resolveAcceleratorTerminologyProfileFromConfig(config);
  return {
    ...profile,
    terminologyProfileKey: terminologyProfile.key,
    intakePageCopy: {
      introLine: applyAcceleratorTerminologyText({
        profile: terminologyProfile,
        text: profile.intakePageCopy.introLine,
      }),
      stepBlurbs: applyAcceleratorTerminologyRecord({
        profile: terminologyProfile,
        copy: profile.intakePageCopy.stepBlurbs,
      }),
    },
  };
}

export function resolveAcceleratorNotificationPresetFromConfig(
  config: ResolvedAcceleratorTenantProductConfig,
) {
  const presetRecord = getAcceleratorNotificationPreset(config.notificationPresetKey);
  if (!presetRecord) {
    throw new Error(`Accelerator notification preset is not configured: ${config.notificationPresetKey}`);
  }

  const preset: AcceleratorNotificationPreset = presetRecord;
  const terminologyProfile = resolveAcceleratorTerminologyProfileFromConfig(config);
  const resolvedPreset: AcceleratorNotificationPreset = {
    ...preset,
    terminologyProfileKey: terminologyProfile.key,
    subjectTemplates: applyAcceleratorTerminologyRecord({
      profile: terminologyProfile,
      copy: preset.subjectTemplates,
    }),
    bodyTemplates: applyAcceleratorTerminologyRecord({
      profile: terminologyProfile,
      copy: preset.bodyTemplates,
    }),
  };

  if (!config.notificationPurposeOverrides) {
    return resolvedPreset;
  }

  const enabledPurposeSet = new Set<AcceleratorNotificationPurposeKey>(resolvedPreset.enabledPurposes);
  const approvalPurposeSet = new Set<AcceleratorNotificationPurposeKey>(resolvedPreset.requiresOperatorApprovalFor);
  const defaultCadence: Record<AcceleratorNotificationPurposeKey, string> = {
    ...resolvedPreset.defaultCadence,
  };
  const copyFamilies: Record<AcceleratorNotificationPurposeKey, string> = {
    ...resolvedPreset.copyFamilies,
  };
  const subjectTemplates: Record<AcceleratorNotificationPurposeKey, string> = {
    ...resolvedPreset.subjectTemplates,
  };
  const bodyTemplates: Record<AcceleratorNotificationPurposeKey, string> = {
    ...resolvedPreset.bodyTemplates,
  };

  for (const purposeKey of ACCELERATOR_NOTIFICATION_PURPOSE_KEYS) {
    const override = config.notificationPurposeOverrides[purposeKey];
    if (!override) {
      continue;
    }

    if (typeof override.enabled === "boolean") {
      if (override.enabled) {
        enabledPurposeSet.add(purposeKey);
      } else {
        enabledPurposeSet.delete(purposeKey);
      }
    }

    if (typeof override.requiresOperatorApproval === "boolean") {
      if (override.requiresOperatorApproval) {
        approvalPurposeSet.add(purposeKey);
      } else {
        approvalPurposeSet.delete(purposeKey);
      }
    }

    if (override.defaultCadence) {
      defaultCadence[purposeKey] = override.defaultCadence;
    }

    if (override.copyFamily) {
      copyFamilies[purposeKey] = override.copyFamily;
    }

    if (override.subjectTemplate) {
      subjectTemplates[purposeKey] = applyAcceleratorTerminologyText({
        profile: terminologyProfile,
        text: override.subjectTemplate,
      });
    }

    if (override.bodyTemplate) {
      bodyTemplates[purposeKey] = applyAcceleratorTerminologyText({
        profile: terminologyProfile,
        text: override.bodyTemplate,
      });
    }
  }

  return {
    ...resolvedPreset,
    enabledPurposes: ACCELERATOR_NOTIFICATION_PURPOSE_KEYS.filter((purposeKey) => enabledPurposeSet.has(purposeKey)),
    requiresOperatorApprovalFor: ACCELERATOR_NOTIFICATION_PURPOSE_KEYS.filter((purposeKey) => approvalPurposeSet.has(purposeKey)),
    defaultCadence,
    copyFamilies,
    subjectTemplates,
    bodyTemplates,
  };
}

export function resolveAcceleratorSourceMappingProfileFromConfig(
  config: ResolvedAcceleratorTenantProductConfig,
) {
  const profile = getAcceleratorSourceMappingProfile(config.sourceMappingProfileKey);
  if (!profile) {
    throw new Error(`Accelerator source mapping profile is not configured: ${config.sourceMappingProfileKey}`);
  }

  return profile;
}
