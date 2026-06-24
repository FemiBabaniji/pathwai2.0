import { describe, expect, it, vi } from "vitest";
import {
  queueFounderNotificationCampaignDeliveries,
} from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import { buildFounderNotificationCampaign } from "@/lib/accelerator/notifications/founder-campaigns";
import { findQuery, createSupabaseMock } from "../helpers/supabase";

describe("founder campaign deliveries", () => {
  it("creates a dedicated accelerator delivery log and queues one background job for deliverable recipients", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-11T10:00:00.000Z"));

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "portal-atlas",
              slug: "atlas-health",
              share_token: "share-atlas",
              share_token_expires_at: null,
              share_token_revoked_at: null,
            },
            {
              id: "portal-sparrow",
              slug: "sparrow-labs",
              share_token: "share-sparrow",
              share_token_expires_at: null,
              share_token_revoked_at: null,
            },
          ],
          error: null,
        };
      }

      if (state.table === "background_jobs" && state.action === "insert") {
        const values = state.values as { scheduled_for?: string };
        return {
          data: {
            id: "job-1",
            scheduled_for: values.scheduled_for,
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const campaign = buildFounderNotificationCampaign({
      tenantId: "tenant-1",
      audience: "specific_portals",
      purpose: "portal_ready",
      status: "sent",
      targetPortalIds: ["portal-atlas", "portal-sparrow"],
    });

    const result = await queueFounderNotificationCampaignDeliveries({
      db: db as never,
      campaign,
      targets: [
        {
          portalId: "portal-atlas",
          portalSlug: "atlas-health",
          founderName: "Alicia Stone",
          founderEmail: "alicia@atlashealth.example.com",
          startupName: "Atlas Health",
        },
        {
          portalId: "portal-sparrow",
          portalSlug: "sparrow-labs",
          founderName: "Sara Pope",
          founderEmail: null,
          startupName: "Sparrow Labs",
          targetWidgetId: "open_to",
          rationale: "Support-needs context is still sparse.",
        },
      ],
      tenantName: "BFN Incubator UofT",
      tenantSlug: "bfn-uoft",
      tenantHostname: "bfn-uoft.coarray.com",
      actorUserId: "user-1",
    });

    expect(result).toMatchObject({
      deliveryCount: 2,
      queuedDeliveries: 1,
      skippedDeliveries: 1,
      jobId: "job-1",
      scheduledFor: "2026-05-11T10:00:00.000Z",
    });

    const deliveryInsert = findQuery(
      db.queries,
      "accelerator_founder_campaign_deliveries",
      "insert",
    );
    const rows = deliveryInsert?.values as Array<Record<string, unknown>>;

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      portal_id: "portal-atlas",
      founder_email: "alicia@atlashealth.example.com",
      status: "pending",
      action_url: "https://bfn-uoft.coarray.com/atlas-health?token=share-atlas",
    });
    expect(rows[1]).toMatchObject({
      portal_id: "portal-sparrow",
      founder_email: null,
      status: "skipped",
      error_message: "Target founder email is missing",
    });

    const jobInsert = findQuery(
      db.queries,
      "background_jobs",
      "insert",
    );

    expect(jobInsert?.values).toMatchObject({
      job_type: "accelerator.founder-campaign.dispatch",
      tenant_id: "tenant-1",
      idempotency_key: `accelerator.founder-campaign.dispatch:${campaign.id}`,
      payload: {
        tenantId: "tenant-1",
        campaignId: campaign.id,
      },
    });

    vi.useRealTimers();
  });
});
