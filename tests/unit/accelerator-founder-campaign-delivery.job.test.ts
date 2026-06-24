import { beforeEach, describe, expect, it, vi } from "vitest";
import { findQuery, createSupabaseMock, findRpcCall } from "../helpers/supabase";

const { sendManagedEmailMock } = vi.hoisted(() => ({
  sendManagedEmailMock: vi.fn(),
}));

vi.mock("@/lib/email/client", () => ({
  sendManagedEmail: sendManagedEmailMock,
}));

describe("accelerator founder campaign delivery job", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("sends scheduled campaign deliveries and records delivery outcome events", { timeout: 30_000 }, async () => {
    sendManagedEmailMock.mockResolvedValue({
      success: true,
      providerMessageId: "msg-1",
      fromAddress: "BFN <noreply@bfn-uoft.coarray.com>",
    });

    const db = createSupabaseMock(
      (state) => {
        if (state.table === "accelerator_founder_notification_campaigns" && state.action === "select") {
          return {
            data: {
              id: "campaign-1",
              tenant_id: "tenant-1",
              audience: "segment",
              purpose: "stale_profile_nudge",
              status: "scheduled",
              target_portal_ids: ["portal-sparrow"],
              subject: "Update your profile",
              body: "Please update your profile.",
              scheduled_at: "2026-05-11T10:00:00.000Z",
              sent_at: null,
              target_count: 1,
              delivery_summary_json: {},
              metadata_json: {},
              created_by: "user-1",
              created_at: "2026-05-11T09:00:00.000Z",
              updated_at: "2026-05-11T09:00:00.000Z",
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
          return {
            data: [{
              id: "delivery-1",
              tenant_id: "tenant-1",
              portal_id: "portal-sparrow",
              campaign_id: "campaign-1",
              campaign_purpose: "stale_profile_nudge",
              campaign_audience: "segment",
              campaign_status: "scheduled",
              channel: "email",
              notification_key: "founder-campaign:campaign-1:portal-sparrow:email",
              founder_name: "Sara Pope",
              founder_email: "sara@sparrowlabs.example.com",
              startup_name: "Sparrow Labs",
              portal_slug: "sparrow-labs",
              target_widget_id: "open_to",
              rationale: "Support-needs context is still sparse.",
              action_url: "https://bfn-uoft.coarray.com/sparrow-labs?token=share-123",
              subject: "Update your profile",
              body_text: "Please update your profile.",
              body_html: "<p>Please update your profile.</p>",
              status: "pending",
              scheduled_for: "2026-05-11T10:00:00.000Z",
              sent_at: null,
              processed_at: null,
              provider_message_id: null,
              from_address: null,
              error_message: null,
              metadata_json: {},
              created_by: "user-1",
            }],
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-1", error: null }),
    );

    const { acceleratorFounderCampaignDeliveryJob } = await import("@/jobs/accelerator-founder-campaign-delivery");
    const result = await acceleratorFounderCampaignDeliveryJob.handler({
      db: db as never,
      job: {
        id: "job-1",
        jobName: "accelerator.founder-campaign-delivery",
        payload: { tenantId: "tenant-1", campaignId: "campaign-1" },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-11T10:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-11T10:05:00.000Z"),
    });

    expect(sendManagedEmailMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      to: "sara@sparrowlabs.example.com",
      subject: "Update your profile",
    }));
    expect(result).toMatchObject({
      campaignId: "campaign-1",
      considered: 1,
      sent: 1,
      suppressed: 0,
      failed: 0,
    });

    const updateQuery = findQuery(
      db.queries,
      "accelerator_founder_campaign_deliveries",
      "update",
      (query) => (query.values as Record<string, unknown>).status === "sent",
    );
    expect(updateQuery?.values).toMatchObject({
      status: "sent",
      provider_message_id: "msg-1",
      from_address: "BFN <noreply@bfn-uoft.coarray.com>",
    });

    const deliveryEvent = findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_notification_delivery_sent"
    ));
    expect(deliveryEvent).toBeTruthy();
    expect((deliveryEvent?.args as Record<string, unknown>).p_payload).toMatchObject({
      campaignId: "campaign-1",
      purpose: "stale_profile_nudge",
      channel: "email",
      targetWidgetId: "open_to",
      rationale: "Support-needs context is still sparse.",
      campaign: {
        id: "campaign-1",
        subject: "Update your profile",
        body: "Please update your profile.",
        questionnaire: null,
      },
    });
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_notification_campaign_sent"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_sparse_profile_nudge_requested"
    ))).toBeTruthy();
  });

  it("records suppressed recipients without throwing the whole worker run", async () => {
    sendManagedEmailMock.mockResolvedValue({
      success: false,
      error: "Recipient is suppressed",
      fromAddress: "BFN <noreply@bfn-uoft.coarray.com>",
      suppressedRecipients: ["alicia@atlashealth.example.com"],
    });

    const db = createSupabaseMock(
      (state) => {
        if (state.table === "accelerator_founder_notification_campaigns" && state.action === "select") {
          return {
            data: {
              id: "campaign-2",
              tenant_id: "tenant-1",
              audience: "specific_portals",
              purpose: "portal_ready",
              status: "sent",
              target_portal_ids: ["portal-atlas"],
              subject: "Your founder networking portal is ready",
              body: "Your portal is ready.",
              scheduled_at: null,
              sent_at: "2026-05-11T10:00:00.000Z",
              target_count: 1,
              delivery_summary_json: {},
              metadata_json: {},
              created_by: "user-1",
              created_at: "2026-05-11T09:00:00.000Z",
              updated_at: "2026-05-11T09:00:00.000Z",
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
          return {
            data: [{
              id: "delivery-2",
              tenant_id: "tenant-1",
              portal_id: "portal-atlas",
              campaign_id: "campaign-2",
              campaign_purpose: "portal_ready",
              campaign_audience: "specific_portals",
              campaign_status: "sent",
              channel: "email",
              notification_key: "founder-campaign:campaign-2:portal-atlas:email",
              founder_name: "Alicia Stone",
              founder_email: "alicia@atlashealth.example.com",
              startup_name: "Atlas Health",
              portal_slug: "atlas-health",
              target_widget_id: null,
              rationale: null,
              action_url: "https://bfn-uoft.coarray.com/atlas-health?token=share-123",
              subject: "Your founder networking portal is ready",
              body_text: "Your portal is ready.",
              body_html: "<p>Your portal is ready.</p>",
              status: "pending",
              scheduled_for: "2026-05-11T10:00:00.000Z",
              sent_at: null,
              processed_at: null,
              provider_message_id: null,
              from_address: null,
              error_message: null,
              metadata_json: {},
              created_by: "user-1",
            }],
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-2", error: null }),
    );

    const { acceleratorFounderCampaignDeliveryJob } = await import("@/jobs/accelerator-founder-campaign-delivery");
    const result = await acceleratorFounderCampaignDeliveryJob.handler({
      db: db as never,
      job: {
        id: "job-2",
        jobName: "accelerator.founder-campaign-delivery",
        payload: { tenantId: "tenant-1", campaignId: "campaign-2" },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-11T10:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-11T10:05:00.000Z"),
    });

    expect(result).toMatchObject({
      considered: 1,
      sent: 0,
      suppressed: 1,
      failed: 0,
    });

    const updateQuery = findQuery(
      db.queries,
      "accelerator_founder_campaign_deliveries",
      "update",
      (query) => (query.values as Record<string, unknown>).status === "suppressed",
    );
    expect(updateQuery?.values).toMatchObject({
      status: "suppressed",
      error_message: "Recipient is suppressed",
    });
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_notification_delivery_suppressed"
    ))).toBeTruthy();
  });

  it("suppresses queued reminder deliveries when founder reminders are disabled", async () => {
    const db = createSupabaseMock(
      (state) => {
        if (state.table === "tenants" && state.action === "select") {
          return {
            data: {
              name: "Tenant One",
              settings: {
                acceleratorAdmin: {
                  notifications: {
                    founderReminders: false,
                  },
                },
              },
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_notification_campaigns" && state.action === "select") {
          return {
            data: {
              id: "campaign-reminders-off",
              tenant_id: "tenant-1",
              audience: "segment",
              purpose: "stale_profile_nudge",
              status: "scheduled",
              target_portal_ids: ["portal-sparrow"],
              subject: "Update your profile",
              body: "Please update your profile.",
              scheduled_at: "2026-05-11T10:00:00.000Z",
              sent_at: null,
              target_count: 1,
              delivery_summary_json: {},
              metadata_json: {},
              created_by: "user-1",
              created_at: "2026-05-11T09:00:00.000Z",
              updated_at: "2026-05-11T09:00:00.000Z",
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
          return {
            data: [{
              id: "delivery-reminders-off",
              tenant_id: "tenant-1",
              portal_id: "portal-sparrow",
              campaign_id: "campaign-reminders-off",
              campaign_purpose: "stale_profile_nudge",
              campaign_audience: "segment",
              campaign_status: "scheduled",
              channel: "email",
              notification_key: "founder-campaign:campaign-reminders-off:portal-sparrow:email",
              founder_name: "Sara Pope",
              founder_email: "sara@sparrowlabs.example.com",
              startup_name: "Sparrow Labs",
              portal_slug: "sparrow-labs",
              target_widget_id: "open_to",
              rationale: "Support-needs context is still sparse.",
              action_url: "https://bfn-uoft.coarray.com/sparrow-labs?token=share-123",
              subject: "Update your profile",
              body_text: "Please update your profile.",
              body_html: "<p>Please update your profile.</p>",
              status: "pending",
              scheduled_for: "2026-05-11T10:00:00.000Z",
              sent_at: null,
              processed_at: null,
              provider_message_id: null,
              from_address: null,
              error_message: null,
              metadata_json: {},
              created_by: "user-1",
            }],
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-reminders-off", error: null }),
    );

    const { acceleratorFounderCampaignDeliveryJob } = await import("@/jobs/accelerator-founder-campaign-delivery");
    const result = await acceleratorFounderCampaignDeliveryJob.handler({
      db: db as never,
      job: {
        id: "job-reminders-off",
        jobName: "accelerator.founder-campaign-delivery",
        payload: { tenantId: "tenant-1", campaignId: "campaign-reminders-off" },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-11T10:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-11T10:05:00.000Z"),
    });

    expect(sendManagedEmailMock).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      campaignId: "campaign-reminders-off",
      considered: 1,
      sent: 0,
      suppressed: 1,
      failed: 0,
    });

    const updateQuery = findQuery(
      db.queries,
      "accelerator_founder_campaign_deliveries",
      "update",
      (query) => (query.values as Record<string, unknown>).status === "suppressed",
    );
    expect(updateQuery?.values).toMatchObject({
      status: "suppressed",
      error_message: "Founder reminders are disabled in accelerator settings.",
    });
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_notification_delivery_suppressed"
    ))).toBeTruthy();
  });

  it("sends Discord campaign deliveries through the Discord agent channel and records the send", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "discord-msg-1" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const db = createSupabaseMock(
      (state) => {
        if (state.table === "accelerator_founder_notification_campaigns" && state.action === "select") {
          return {
            data: {
              id: "campaign-3",
              tenant_id: "tenant-1",
              audience: "specific_portals",
              purpose: "update_request",
              status: "sent",
              target_portal_ids: ["portal-sparrow"],
              subject: "Quick founder update",
              body: "Share your latest startup update.",
              scheduled_at: null,
              sent_at: "2026-05-11T10:00:00.000Z",
              target_count: 1,
              delivery_summary_json: {},
              metadata_json: {
                deliveryChannel: "discord",
              },
              created_by: "user-1",
              created_at: "2026-05-11T09:00:00.000Z",
              updated_at: "2026-05-11T09:00:00.000Z",
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
          return {
            data: [{
              id: "delivery-3",
              tenant_id: "tenant-1",
              portal_id: "portal-sparrow",
              campaign_id: "campaign-3",
              campaign_purpose: "update_request",
              campaign_audience: "specific_portals",
              campaign_status: "sent",
              channel: "discord",
              notification_key: "founder-campaign:campaign-3:portal-sparrow:discord",
              founder_name: "Sara Pope",
              founder_email: "sara@sparrowlabs.example.com",
              startup_name: "Sparrow Labs",
              portal_slug: "sparrow-labs",
              target_widget_id: "open_to",
              rationale: "Support-needs context is still sparse.",
              action_url: "https://bfn-uoft.coarray.com/sparrow-labs?token=share-123",
              subject: "Quick founder update",
              body_text: "<@discord-user-sparrow> Share your latest startup update.",
              body_html: "",
              status: "pending",
              scheduled_for: "2026-05-11T10:00:00.000Z",
              sent_at: null,
              processed_at: null,
              provider_message_id: null,
              from_address: null,
              error_message: null,
              metadata_json: {
                discordChannelId: "channel-1",
                discordGuildId: "guild-1",
                discordUserId: "discord-user-sparrow",
              },
              created_by: "user-1",
            }],
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-3", error: null }),
    );

    const previousToken = process.env.DISCORD_BOT_TOKEN;
    process.env.DISCORD_BOT_TOKEN = "discord-token";
    try {
      const { acceleratorFounderCampaignDeliveryJob } = await import("@/jobs/accelerator-founder-campaign-delivery");
      const result = await acceleratorFounderCampaignDeliveryJob.handler({
        db: db as never,
        job: {
          id: "job-3",
          jobName: "accelerator.founder-campaign-delivery",
          payload: { tenantId: "tenant-1", campaignId: "campaign-3" },
          tenantId: "tenant-1",
          attempts: 1,
          maxAttempts: 4,
          scheduledFor: "2026-05-11T10:00:00.000Z",
          lockedBy: "worker-1",
          idempotencyKey: null,
          status: "processing",
          errorMessage: null,
        },
        workerId: "worker-1",
        now: new Date("2026-05-11T10:05:00.000Z"),
      });

      expect(sendManagedEmailMock).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledWith(
        "https://discord.com/api/v10/channels/channel-1/messages",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bot discord-token",
          }),
        }),
      );
      expect(result).toMatchObject({
        campaignId: "campaign-3",
        considered: 1,
        sent: 1,
        suppressed: 0,
        failed: 0,
      });

      const updateQuery = findQuery(
        db.queries,
        "accelerator_founder_campaign_deliveries",
        "update",
        (query) => (query.values as Record<string, unknown>).status === "sent",
      );
      expect(updateQuery?.values).toMatchObject({
        status: "sent",
        provider_message_id: "discord-msg-1",
        from_address: null,
      });
      expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
        (call.args as Record<string, unknown>).p_event_type === "founder_notification_delivery_sent"
        && ((call.args as Record<string, unknown>).p_payload as Record<string, unknown>).channel === "discord"
      ))).toBeTruthy();
    } finally {
      process.env.DISCORD_BOT_TOKEN = previousToken;
      vi.unstubAllGlobals();
    }
  });
});
