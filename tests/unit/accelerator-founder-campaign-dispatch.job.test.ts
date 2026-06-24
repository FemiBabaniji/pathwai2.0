import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const { sendManagedEmailMock } = vi.hoisted(() => ({
  sendManagedEmailMock: vi.fn(),
}));

vi.mock("@/lib/email/client", () => ({
  sendManagedEmail: sendManagedEmailMock,
}));

describe("accelerator founder campaign dispatch job", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("dispatches due founder campaign deliveries and updates the durable campaign record", async () => {
    sendManagedEmailMock.mockResolvedValue({
      success: true,
      providerMessageId: "msg-1",
      fromAddress: "BFN <noreply@bfn-uoft.coarray.com>",
    });

    const db = createSupabaseMock(
      (state) => {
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
              created_at: "2026-05-11T09:55:00.000Z",
              updated_at: "2026-05-11T09:55:00.000Z",
            },
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-1", error: null }),
    );

    const { acceleratorFounderCampaignDispatchJob } = await import("@/jobs/accelerator-founder-campaign-dispatch");
    const result = await acceleratorFounderCampaignDispatchJob.handler({
      db: db as never,
      job: {
        id: "job-1",
        jobName: "accelerator.founder-campaign.dispatch",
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

    expect(result).toMatchObject({
      campaignId: "campaign-1",
      sent: 1,
      failed: 0,
    });

    expect(findQuery(db.queries, "accelerator_founder_notification_campaigns", "upsert")?.values).toMatchObject({
      id: "campaign-1",
      tenant_id: "tenant-1",
      status: "sent",
      sent_at: "2026-05-11T10:05:00.000Z",
    });
  });
});
