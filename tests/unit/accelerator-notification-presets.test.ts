import { describe, expect, it } from "vitest";
import {
  getAcceleratorNotificationPreset,
  isAcceleratorNotificationPurposeEnabled,
} from "@/lib/accelerator/productization";
import { renderFounderCampaignEmail } from "@/lib/accelerator/notifications/founder-campaign-email-templates";
import {
  buildFounderNotificationCampaign,
  isFounderNotificationPurposeEnabled,
} from "@/lib/accelerator/notifications/founder-campaigns";

describe("accelerator notification presets", () => {
  it("drives campaign subject and body defaults from the resolved preset", () => {
    const notificationPreset = getAcceleratorNotificationPreset("generic_founder_notifications_v1");
    expect(notificationPreset).not.toBeNull();

    const campaign = buildFounderNotificationCampaign({
      tenantId: "tenant-1",
      audience: "all_founders",
      purpose: "update_request",
      targetPortalIds: ["portal-1"],
      notificationPreset,
    });

    expect(campaign.subject).toBe("Please refresh your founder profile");
    expect(campaign.body).toContain("Please review your founder profile");
  });

  it("keeps purpose availability bounded by the preset", () => {
    const notificationPreset = getAcceleratorNotificationPreset("bfn_founder_notifications_v1");
    expect(notificationPreset).not.toBeNull();

    expect(isFounderNotificationPurposeEnabled({
      purpose: "portal_ready",
      notificationPreset,
    })).toBe(true);
    expect(isAcceleratorNotificationPurposeEnabled({
      preset: notificationPreset!,
      purpose: "context_refresh",
    })).toBe(true);
  });

  it("passes the preset copy family into founder-facing email rendering", () => {
    const notificationPreset = getAcceleratorNotificationPreset("generic_founder_notifications_v1");
    const campaign = buildFounderNotificationCampaign({
      tenantId: "tenant-1",
      audience: "specific_portals",
      purpose: "portal_ready",
      targetPortalIds: ["portal-1"],
      notificationPreset,
    });

    const rendered = renderFounderCampaignEmail({
      campaign,
      target: {
        portalId: "portal-1",
        portalSlug: "atlas-health",
        founderName: "Alicia Stone",
        founderEmail: "alicia@atlashealth.example.com",
        startupName: "Atlas Health",
      },
      tenantName: "New Harbour Accelerator",
      portalUrl: "https://tenant.coarray.com/atlas-health?token=share-1",
      copyFamily: notificationPreset?.copyFamilies.portal_ready ?? null,
    });

    expect(rendered.text).toContain("Open your portal");
    expect(rendered.html).toContain("Open your portal");
  });
});
