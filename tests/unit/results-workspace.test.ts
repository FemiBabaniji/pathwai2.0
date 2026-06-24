import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";
import {
  buildTenantCapabilityFixtureIndex,
  buildTenantCapabilityRecord,
} from "./tenant-controller-capabilities.fixtures";

const {
  loadAcceleratorRequestWorkspaceMock,
  loadFounderNotificationCampaignRecordsMock,
  loadFounderNotificationCampaignDeliveriesMock,
  loadTenantPortfolioIndexMock,
} = vi.hoisted(() => ({
  loadAcceleratorRequestWorkspaceMock: vi.fn(),
  loadFounderNotificationCampaignRecordsMock: vi.fn(),
  loadFounderNotificationCampaignDeliveriesMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/request-workspace", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/request-workspace")>("@/lib/accelerator/request-workspace");
  return {
    ...actual,
    loadAcceleratorRequestWorkspace: loadAcceleratorRequestWorkspaceMock,
  };
});

vi.mock("@/lib/accelerator/notifications/founder-campaign-records", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/notifications/founder-campaign-records")>("@/lib/accelerator/notifications/founder-campaign-records");
  return {
    ...actual,
    loadFounderNotificationCampaignRecords: loadFounderNotificationCampaignRecordsMock,
  };
});

vi.mock("@/lib/accelerator/notifications/founder-campaign-deliveries", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/notifications/founder-campaign-deliveries")>("@/lib/accelerator/notifications/founder-campaign-deliveries");
  return {
    ...actual,
    loadFounderNotificationCampaignDeliveries: loadFounderNotificationCampaignDeliveriesMock,
  };
});

vi.mock("@/lib/accelerator/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller")>("@/lib/accelerator/tenant-controller");
  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

describe("results workspace", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    loadAcceleratorRequestWorkspaceMock.mockResolvedValue({
      requestCount: 1,
      founderCount: 1,
      founders: [{
        portalId: "portal-1",
        portalSlug: "sora-health",
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
        stage: "Pilot",
        cohort: "Cohort 7",
      }],
      requests: [{
        requestType: "recurring",
        cadenceLabel: "Quarterly",
        questionCount: 5,
        requiredCount: 3,
        recipientCount: 1,
        nextSendAt: "2099-05-20T09:00:00.000Z",
        campaignTemplateId: "template-1",
        template: {
          questionnaireSlug: "quarterly-check-in",
          title: "BFN quarterly founder check-in",
        },
        cycles: [{
          id: "cycle-1",
          campaignId: "campaign-request",
          cycleKey: "Q2-2026",
          cycleLabel: "Q2 2026",
          createdAt: "2026-05-05T10:00:00.000Z",
          scheduledAt: null,
          sentAt: "2026-05-05T10:00:00.000Z",
          dueAt: "2099-05-20T09:00:00.000Z",
          targetCount: 1,
          submittedCount: 1,
          statusCounts: {
            not_sent: 0,
            sent: 0,
            opened: 0,
            in_progress: 0,
            submitted: 1,
            overdue: 0,
          },
          recipients: [{
            portalId: "portal-1",
            portalSlug: "sora-health",
            founderName: "Naomi Clarke",
            startupName: "Sora Health",
            status: "submitted",
            lastActivityAt: "2026-05-06T12:15:00.000Z",
            submittedAt: "2026-05-06T12:15:00.000Z",
            reminderCount: 0,
          }],
        }],
      }],
    });

    loadFounderNotificationCampaignRecordsMock.mockResolvedValue([
      {
        id: "campaign-request",
        purpose: "update_request",
        status: "sent",
        deliveryChannel: "portal",
        targetCount: 1,
        targetPortalIds: ["portal-1"],
        subject: "BFN quarterly founder check-in",
        body: "Portal request body",
        metadata: {
          source: "request_builder",
          questionnaireTemplateSlug: "quarterly-check-in",
          questionnaireTemplateTitle: "BFN quarterly founder check-in",
          cycleKey: "Q2-2026",
          cycleLabel: "Q2 2026",
        },
        createdAt: "2026-05-05T10:00:00.000Z",
        sentAt: "2026-05-05T10:00:00.000Z",
        scheduledAt: null,
      },
      {
        id: "campaign-generic",
        purpose: "context_refresh",
        status: "scheduled",
        deliveryChannel: "email",
        targetCount: 4,
        targetPortalIds: [],
        subject: "Context refresh request",
        body: "Email body",
        metadata: {},
        createdAt: "2026-05-07T10:00:00.000Z",
        sentAt: null,
        scheduledAt: "2026-05-08T09:00:00.000Z",
      },
    ]);

    loadFounderNotificationCampaignDeliveriesMock.mockResolvedValue([
      {
        id: "delivery-1",
        campaignId: "campaign-request",
        portalId: "portal-1",
        channel: "portal",
        status: "failed",
        errorMessage: "Portal token expired.",
        scheduledFor: "2026-05-05T10:00:00.000Z",
        sentAt: null,
        processedAt: "2026-05-05T10:03:00.000Z",
      },
    ]);

    loadTenantPortfolioIndexMock.mockResolvedValue(buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-1",
        portalSlug: "sora-health",
        startupName: "Sora Health",
        founderName: "Naomi Clarke",
        founderEmail: "naomi@sora.example.com",
        founderRole: "CEO",
        founderLocation: "Toronto",
        founderBio: "Building coordination tooling for digital clinics.",
        headline: "Coordination tooling for digital clinics",
        stage: "Seed",
        cohort: "Cohort 7",
        industries: ["Health Tech"],
        supportAreas: ["Fundraising"],
        expertiseOffered: ["Product Strategy"],
        goals: ["Three new pilot sites"],
        updatedAt: "2026-05-06T12:15:00.000Z",
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-2",
        portalSlug: "lattice-care",
        startupName: "Lattice Care",
        founderName: "Amina Yusuf",
        founderEmail: "amina@lattice.example.com",
        founderRole: "Founder",
        founderLocation: "Toronto",
        founderBio: "Workflow automation for care navigation teams.",
        headline: "Workflow automation for care navigation teams",
        stage: "Pre-seed",
        cohort: "Cohort 8",
        industries: ["Health Tech"],
        supportAreas: ["Fundraising"],
        expertiseOffered: ["Product Strategy"],
        goals: ["Secure two design partners"],
        updatedAt: "2026-05-05T09:30:00.000Z",
      }),
    ]));
  });

  it("projects request, campaign, submission, and failure activity into one operator feed", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [
            {
              engagement_id: "portal-1",
              event_type: "founder_request_opened",
              created_at: "2026-05-06T11:00:00.000Z",
              payload: {
                campaignId: "campaign-request",
                requestTitle: "BFN quarterly founder check-in",
              },
            },
            {
              engagement_id: "portal-1",
              event_type: "founder_questionnaire_draft_saved",
              created_at: "2026-05-06T11:10:00.000Z",
              payload: {
                campaignId: "campaign-request",
                requestTitle: "BFN quarterly founder check-in",
                answerCount: 2,
              },
            },
            {
              engagement_id: "portal-1",
              event_type: "founder_questionnaire_submitted",
              created_at: "2026-05-06T12:15:00.000Z",
              payload: {
                campaignId: "campaign-request",
                requestTitle: "BFN quarterly founder check-in",
                changedCanonicalPaths: ["venture_summary.one_liner"],
                mappedDraftKeys: ["startupOneLiner"],
              },
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadAcceleratorResultsWorkspace } = await import("@/lib/accelerator/results-workspace");
    const result = await loadAcceleratorResultsWorkspace({
      db: db as never,
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
    });

    expect(result.requestCount).toBe(1);
    expect(result.counts.requests).toBeGreaterThanOrEqual(4);
    expect(result.counts.submissions).toBe(2);
    expect(result.counts.failures).toBe(1);

    expect(result.items.map((item) => item.category)).toEqual(expect.arrayContaining([
      "campaign_sent",
      "campaign_scheduled",
      "delivery_failed",
      "request_opened",
      "request_draft_saved",
      "submission_received",
      "profile_updated_from_submission",
      "cycle_progress",
    ]));

    const requestSend = result.items.find((item) => item.category === "campaign_sent" && item.requestSlug === "quarterly-check-in");
    expect(requestSend).toMatchObject({
      summary: "BFN quarterly founder check-in sent to 1 founder",
      links: expect.arrayContaining([
        expect.objectContaining({
          href: "/bfn-uoft/dashboard/requests?request=quarterly-check-in&cycle=Q2-2026",
          label: "Open cycle",
        }),
      ]),
    });

    const draftSaved = result.items.find((item) => item.category === "request_draft_saved");
    expect(draftSaved?.summary).toBe("Naomi Clarke saved progress on BFN quarterly founder check-in");

    const profileUpdated = result.items.find((item) => item.category === "profile_updated_from_submission");
    expect(profileUpdated?.detail).toBe("2 mapped fields changed.");

    expect(result.sponsorReport.summary).toContain("2 ventures across 2 cohorts");
    expect(result.sponsorReport.metrics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "ventures",
        value: "2",
      }),
      expect.objectContaining({
        id: "responses",
        value: "1",
        detail: expect.stringContaining("100% response rate"),
      }),
    ]));
    expect(result.sponsorReport.highlights).toEqual(expect.arrayContaining([
      expect.objectContaining({
        title: "Common need cluster: Fundraising",
      }),
    ]));
    expect(result.sponsorReport.cycles[0]).toMatchObject({
      title: "BFN quarterly founder check-in · Q2 2026",
      responseLabel: "100% response rate",
    });
    expect(result.sponsorReport.spotlights[0]).toMatchObject({
      startupName: "Sora Health",
      founderName: "Naomi Clarke",
    });

    expect(result.portfolioRecords.find((record) => record.portalId === "portal-1")?.directoryProfile).toMatchObject({
      cohort: "Cohort 7",
      founderName: "Naomi Clarke",
      founderRole: "CEO",
      industries: ["Health Tech"],
      slug: "sora-health",
      startupName: "Sora Health",
      supportAreas: ["Fundraising"],
    });
  });

  it("skips request telemetry queries when there are no request cycles", async () => {
    loadAcceleratorRequestWorkspaceMock.mockResolvedValue({
      founderCount: 0,
      founders: [],
      requests: [],
    });
    loadFounderNotificationCampaignRecordsMock.mockResolvedValue([
      {
        id: "campaign-generic",
        purpose: "context_refresh",
        status: "scheduled",
        deliveryChannel: "email",
        targetCount: 4,
        targetPortalIds: [],
        subject: "Context refresh request",
        body: "Email body",
        metadata: {},
        createdAt: "2026-05-07T10:00:00.000Z",
        sentAt: null,
        scheduledAt: "2026-05-08T09:00:00.000Z",
      },
    ]);
    loadFounderNotificationCampaignDeliveriesMock.mockResolvedValue([]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_events") {
        throw new Error("results workspace should not query request telemetry without request cycles");
      }
      return { data: null, error: null };
    });

    const { loadAcceleratorResultsWorkspace } = await import("@/lib/accelerator/results-workspace");
    const result = await loadAcceleratorResultsWorkspace({
      db: db as never,
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
    });

    expect(result.requestCount).toBe(0);
    expect(result.counts.requests).toBe(0);
    expect(result.items.map((item) => item.category)).toEqual(["campaign_scheduled"]);
    expect(result.sponsorReport.cycles).toEqual([]);
    expect(result.sponsorReport.metrics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "cycles",
        value: "0",
      }),
      expect.objectContaining({
        id: "responses",
        detail: "No founder reporting cycles have launched yet",
      }),
    ]));
  });
});
