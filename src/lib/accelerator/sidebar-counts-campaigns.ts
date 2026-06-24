import type {
  AcceleratorAdminSettings,
} from "@/lib/accelerator/admin-settings";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import {
  isFounderNotificationPurposeAllowedByAdminSettings,
  type FounderNotificationCampaignPurpose,
} from "@/lib/accelerator/notifications/founder-campaigns";
import {
  resolveAcceleratorNotificationPresetFromConfig,
  type ResolvedAcceleratorTenantProductConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import type { SupabaseClient } from "@supabase/supabase-js";

const MANUAL_CAMPAIGN_PURPOSES = [
  "portal_ready",
  "stale_profile_nudge",
  "context_refresh",
  "update_request",
] as const satisfies readonly FounderNotificationCampaignPurpose[];

export async function loadCampaignCountDependencies(args: {
  db: SupabaseClient;
  tenantId: string;
  tenantName: string;
  settings?: AcceleratorAdminSettings | null;
  productConfig?: ResolvedAcceleratorTenantProductConfig | null;
}) {
  const [settings, productConfig] = await Promise.all([
    args.settings ?? loadAcceleratorAdminSettingsForTenant({
      db: args.db,
      tenantId: args.tenantId,
      tenantName: args.tenantName,
    }),
    args.productConfig === undefined
      ? loadAcceleratorTenantProductConfig({
          db: args.db,
          tenantId: args.tenantId,
        })
      : args.productConfig,
  ]);

  return {
    productConfig,
    settings,
  };
}

export function computeManualCampaignCount(args: {
  productConfig?: ResolvedAcceleratorTenantProductConfig | null;
  settings: AcceleratorAdminSettings | null;
}) {
  const notificationPreset = args.productConfig
    ? resolveAcceleratorNotificationPresetFromConfig(args.productConfig)
    : null;

  return MANUAL_CAMPAIGN_PURPOSES.filter((purpose) => (
    isFounderNotificationPurposeAllowedByAdminSettings({
      purpose,
      settings: args.settings,
    })
    && (notificationPreset ? notificationPreset.enabledPurposes.includes(purpose) : true)
  )).length;
}
