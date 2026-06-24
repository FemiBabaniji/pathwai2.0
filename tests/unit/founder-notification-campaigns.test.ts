import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import {
  buildFounderNotificationCampaign,
  recordFounderNotificationCampaign,
  resolveFounderNotificationCampaignTargets,
} from "@/lib/accelerator/notifications/founder-campaigns";
import { buildTenantControllerRecommendations } from "@/lib/accelerator/tenant-controller";
import { createSupabaseMock, findRpcCall } from "../helpers/supabase";
import { buildMultiFounderTenantIndexFixture } from "./tenant-controller-capabilities.fixtures";

describe("founder notification campaigns", () => {
  it("builds a default campaign contract with sorted target portal ids", () => {
    const campaign = buildFounderNotificationCampaign({
      tenantId: "tenant-1",
      audience: "specific_portals",
      purpose: "portal_ready",
      targetPortalIds: ["portal-zeta", "portal-alpha"],
    });

    expect(campaign).toMatchObject({
      tenantId: "tenant-1",
      audience: "specific_portals",
      purpose: "portal_ready",
      status: "draft",
      targetPortalIds: ["portal-alpha", "portal-zeta"],
      subject: "Your founder networking portal is ready",
    });
    expect(campaign.body).toContain("Open it, strengthen any sections");
  });

  it("resolves sparse-profile segment targets from tenant-controller recommendations", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const recommendations = buildTenantControllerRecommendations({ index });
    const staleSignals = [{
      tenantId: "tenant-1",
      portalId: "portal-sparrow",
      portalSlug: "sparrow-labs",
      founderName: "Sara Pope",
      founderEmail: "sara@sparrowlabs.example.com",
      startupName: "Sparrow Labs",
      status: "stale" as const,
      severity: "high" as const,
      targetWidgetId: "open_to" as const,
      summary: "Sparrow Labs has stale networking profile signals (90 days since the last meaningful update).",
      rationale: "Last founder activity was recorded on 2026-02-12. Refresh founder positioning or current asks so search, matching, and operator follow-up stay accurate.",
      lastActivityAt: "2026-02-12T12:00:00.000Z",
      staleSince: "2026-02-12T12:00:00.000Z",
      staleDays: 90,
      generatedAt: "2026-05-12T12:00:00.000Z",
      detectedAt: "2026-05-12T12:00:00.000Z",
      metadata: {},
      lastReason: null,
      lastTriggerEventType: null,
    }];

    const targets = resolveFounderNotificationCampaignTargets({
      index,
      audience: "segment",
      purpose: "stale_profile_nudge",
      recommendations,
      staleSignals,
    });

    expect(targets).toEqual([
      expect.objectContaining({
        portalId: "portal-sparrow",
        portalSlug: "sparrow-labs",
        founderName: "Sara Pope",
        founderEmail: "sara@sparrowlabs.example.com",
        targetWidgetId: "open_to",
      }),
    ]);
    expect(targets[0]?.rationale).toContain("Last founder activity was recorded");
  });

  it("suppresses sparse-profile segment targeting when sparse founder prompts are disabled", () => {
    const index = buildMultiFounderTenantIndexFixture();
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const targets = resolveFounderNotificationCampaignTargets({
      index,
      audience: "segment",
      purpose: "stale_profile_nudge",
      staleSignals: [{
        tenantId: "tenant-1",
        portalId: "portal-sparrow",
        portalSlug: "sparrow-labs",
        founderName: "Sara Pope",
        founderEmail: "sara@sparrowlabs.example.com",
        startupName: "Sparrow Labs",
        status: "stale" as const,
        severity: "high" as const,
        targetWidgetId: "open_to" as const,
        summary: "Sparrow Labs has stale networking profile signals (90 days since the last meaningful update).",
        rationale: "Last founder activity was recorded on 2026-02-12. Refresh founder positioning or current asks so search, matching, and operator follow-up stay accurate.",
        lastActivityAt: "2026-02-12T12:00:00.000Z",
        staleSince: "2026-02-12T12:00:00.000Z",
        staleDays: 90,
        generatedAt: "2026-05-12T12:00:00.000Z",
        detectedAt: "2026-05-12T12:00:00.000Z",
        metadata: {},
        lastReason: null,
        lastTriggerEventType: null,
      }],
      settings: {
        ...defaults,
        promptSparseProfiles: false,
      },
    });

    expect(targets).toEqual([]);
  });

  it.each([
    "stale_profile_nudge",
    "context_refresh",
    "update_request",
  ] as const)("suppresses %s targets when founder reminders are disabled", (purpose) => {
    const index = buildMultiFounderTenantIndexFixture();
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const targets = resolveFounderNotificationCampaignTargets({
      index,
      audience: "specific_portals",
      purpose,
      targetPortalIds: ["portal-sparrow"],
      settings: {
        ...defaults,
        notifications: {
          ...defaults.notifications,
          founderReminders: false,
        },
      },
    });

    expect(targets).toEqual([]);
  });

  it("records portal-ready campaign sends as auditable request and sent events", async () => {
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: "evt-1", error: null }),
    );
    const campaign = buildFounderNotificationCampaign({
      tenantId: "tenant-1",
      audience: "specific_portals",
      purpose: "portal_ready",
      status: "sent",
      targetPortalIds: ["portal-atlas"],
      sentAt: "2026-05-10T12:00:00.000Z",
    });

    const result = await recordFounderNotificationCampaign({
      db: db as never,
      campaign,
      actorId: "user-1",
      actorType: "user",
      targets: [{
        portalId: "portal-atlas",
        portalSlug: "atlas-health",
        founderName: "Alicia Stone",
        founderEmail: "alicia@atlashealth.example.com",
        startupName: "Atlas Health",
      }],
    });

    expect(result.eventTypes).toEqual([
      "founder_notification_campaign_created",
      "founder_notification_campaign_sent",
      "founder_networking_portal_ready_notification_requested",
      "founder_networking_portal_ready_notification_sent",
    ]);
    expect(result.eventIds).toHaveLength(4);
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_sent"
    ))).toBeTruthy();
  });

  it("records bulk founder update requests as first-class campaign events", async () => {
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: "evt-2", error: null }),
    );
    const campaign = buildFounderNotificationCampaign({
      tenantId: "tenant-1",
      audience: "segment",
      purpose: "update_request",
      status: "sent",
      targetPortalIds: ["portal-sparrow"],
      sentAt: "2026-05-10T12:00:00.000Z",
    });

    const result = await recordFounderNotificationCampaign({
      db: db as never,
      campaign,
      actorId: "user-1",
      actorType: "user",
      targets: [{
        portalId: "portal-sparrow",
        portalSlug: "sparrow-labs",
        founderName: "Sara Pope",
        founderEmail: "sara@sparrowlabs.example.com",
        startupName: "Sparrow Labs",
        targetWidgetId: "open_to",
        rationale: "Sparrow Labs is missing enough portfolio signals to support reliable cohort matching and recommendations.",
      }],
    });

    expect(result.eventTypes).toEqual([
      "founder_notification_campaign_created",
      "founder_notification_campaign_sent",
      "founder_bulk_update_requested",
    ]);
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_bulk_update_requested"
    ))).toBeTruthy();
  });
});
