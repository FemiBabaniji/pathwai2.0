import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const {
  loadAcceleratorQuestionnaireTemplatesMock,
  loadFounderNotificationCampaignTemplatesMock,
  loadFounderNotificationCampaignRecordsMock,
  loadFounderNotificationCampaignDeliveriesMock,
  loadTenantPortfolioIndexMock,
} = vi.hoisted(() => ({
  loadAcceleratorQuestionnaireTemplatesMock: vi.fn(),
  loadFounderNotificationCampaignTemplatesMock: vi.fn(),
  loadFounderNotificationCampaignRecordsMock: vi.fn(),
  loadFounderNotificationCampaignDeliveriesMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/questionnaire-templates", () => ({
  loadAcceleratorQuestionnaireTemplates: loadAcceleratorQuestionnaireTemplatesMock,
}));

vi.mock("@/lib/accelerator/notifications/founder-campaign-templates", () => ({
  loadFounderNotificationCampaignTemplates: loadFounderNotificationCampaignTemplatesMock,
}));

vi.mock("@/lib/accelerator/notifications/founder-campaign-records", () => ({
  loadFounderNotificationCampaignRecords: loadFounderNotificationCampaignRecordsMock,
}));

vi.mock("@/lib/accelerator/notifications/founder-campaign-deliveries", () => ({
  loadFounderNotificationCampaignDeliveries: loadFounderNotificationCampaignDeliveriesMock,
}));

vi.mock("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index", () => ({
  loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
}));

describe("request workspace", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    loadAcceleratorQuestionnaireTemplatesMock.mockResolvedValue([
      {
        id: "questionnaire-1",
        questionnaireSlug: "weekly-pulse",
        title: "Weekly pulse",
        description: "Share the latest founder update.",
        kind: "recurring_check_in",
        deliveryMode: "portal_request",
        status: "live",
        updatedAt: "2026-05-01T10:00:00.000Z",
        distribution: {
          requestType: "recurring",
          launchMode: "next_scheduled_cycle",
          targetMode: "specific_portals",
          targetPortalIds: ["portal-1"],
          schedule: {
            cadence: "weekly",
            intervalValue: 1,
            intervalUnit: "weeks",
            dueDay: 1,
            sendTime: "09:00",
            timezone: "America/Toronto",
            weekdaysOnly: true,
            scheduledAt: null,
          },
          reminders: [],
          automationFlags: {
            operatorPreflightReminder: true,
            deliverabilityAlerts: true,
            aiResponseSummary: true,
          },
        },
        sections: [{
          id: "section-1",
          title: "Pulse",
          description: null,
          questions: [{
            id: "traction_update",
            label: "What changed?",
            helpText: null,
            type: "text",
            required: true,
            options: [],
            saveTarget: {
              kind: "mapped_field",
              draftKey: "startupOneLiner",
            },
          }],
        }],
      },
    ]);
    loadFounderNotificationCampaignTemplatesMock.mockResolvedValue([]);
    loadFounderNotificationCampaignRecordsMock.mockResolvedValue([
      {
        id: "campaign-1",
        purpose: "update_request",
        status: "sent",
        subject: "Weekly pulse",
        createdAt: "2026-05-05T10:00:00.000Z",
        updatedAt: "2026-05-05T10:00:00.000Z",
        scheduledAt: "2026-05-05T10:00:00.000Z",
        sentAt: "2026-05-05T10:05:00.000Z",
        targetPortalIds: ["portal-1"],
        metadata: {
          questionnaireTemplateSlug: "weekly-pulse",
          questionnaireTemplateId: "questionnaire-1",
          dueAt: "2099-05-10T09:00:00.000Z",
        },
      },
    ]);
    loadFounderNotificationCampaignDeliveriesMock.mockResolvedValue([
      {
        campaignId: "campaign-1",
        portalId: "portal-1",
        scheduledFor: "2026-05-05T10:00:00.000Z",
        sentAt: "2026-05-05T10:05:00.000Z",
      },
    ]);
    loadTenantPortfolioIndexMock.mockResolvedValue({
      records: [{
        portalId: "portal-1",
        portalSlug: "sora-health",
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
        stage: "Pilot",
        cohort: "Cohort 7",
      }],
    });
  });

  it("derives in-progress request status from persisted questionnaire drafts instead of draft events", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "portal-1",
            slug: "sora-health",
            name: "Sora Health",
            portal_state: {
              acceleratorDataPack: {
                questionnaires: {
                  drafts: [
                    {
                      requestId: "request-1",
                      campaignId: "campaign-1",
                      questionnaireId: "questionnaire-1",
                      updatedAt: "2026-05-06T11:15:00.000Z",
                      answers: {
                        traction_update: "Draft update",
                      },
                    },
                  ],
                  responses: [],
                },
              },
            },
          }],
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadAcceleratorRequestWorkspace } = await import("@/lib/accelerator/request-workspace");
    const result = await loadAcceleratorRequestWorkspace({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(result.requests).toHaveLength(1);
    expect(result.requests[0]?.cycles[0]?.recipients[0]).toMatchObject({
      answerPreview: "Draft update",
      answerPrompt: "What changed?",
      answerSource: "draft",
      portalId: "portal-1",
      status: "in_progress",
      lastActivityAt: "2026-05-06T11:15:00.000Z",
      submittedAt: null,
    });
    expect(result.requests[0]?.cycles[0]?.statusCounts.in_progress).toBe(1);
  });

  it("keeps repeated questionnaire cycles isolated by campaign and still matches template-id-only runs", async () => {
    loadFounderNotificationCampaignRecordsMock.mockResolvedValue([
      {
        id: "campaign-older",
        purpose: "update_request",
        status: "sent",
        subject: "Weekly pulse",
        createdAt: "2026-05-01T10:00:00.000Z",
        updatedAt: "2026-05-01T10:00:00.000Z",
        scheduledAt: "2026-05-01T10:00:00.000Z",
        sentAt: "2026-05-01T10:05:00.000Z",
        targetPortalIds: ["portal-1"],
        metadata: {
          questionnaireTemplateSlug: "weekly-pulse",
          questionnaireTemplateId: "questionnaire-1",
          dueAt: "2099-05-03T09:00:00.000Z",
        },
      },
      {
        id: "campaign-newer",
        purpose: "update_request",
        status: "sent",
        subject: "Weekly pulse",
        createdAt: "2026-05-05T10:00:00.000Z",
        updatedAt: "2026-05-05T10:00:00.000Z",
        scheduledAt: "2026-05-05T10:00:00.000Z",
        sentAt: "2026-05-05T10:05:00.000Z",
        targetPortalIds: ["portal-1"],
        metadata: {
          questionnaireTemplateId: "questionnaire-1",
          dueAt: "2099-05-10T09:00:00.000Z",
        },
      },
    ]);
    loadFounderNotificationCampaignDeliveriesMock.mockResolvedValue([
      {
        campaignId: "campaign-older",
        portalId: "portal-1",
        scheduledFor: "2026-05-01T10:00:00.000Z",
        sentAt: "2026-05-01T10:05:00.000Z",
      },
      {
        campaignId: "campaign-newer",
        portalId: "portal-1",
        scheduledFor: "2026-05-05T10:00:00.000Z",
        sentAt: "2026-05-05T10:05:00.000Z",
      },
    ]);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "portal-1",
            slug: "sora-health",
            name: "Sora Health",
            portal_state: {
              acceleratorDataPack: {
                questionnaires: {
                  drafts: [],
                  responses: [
                    {
                      id: "response-1",
                      requestId: "request-older",
                      campaignId: "campaign-older",
                      questionnaireId: "questionnaire-1",
                      submittedAt: "2026-05-02T12:00:00.000Z",
                      submissionChannel: "portal",
                      submittedByActorId: null,
                      submittedByActorType: "founder",
                      answers: {
                        traction_update: "Older cycle response",
                      },
                      customFieldAnswers: {},
                    },
                  ],
                },
              },
            },
          }],
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadAcceleratorRequestWorkspace } = await import("@/lib/accelerator/request-workspace");
    const result = await loadAcceleratorRequestWorkspace({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(result.requests).toHaveLength(1);
    expect(result.requests[0]?.cycles).toHaveLength(2);
    expect(result.requests[0]?.cycles[0]).toMatchObject({
      campaignId: "campaign-newer",
      targetCount: 1,
      submittedCount: 0,
    });
    expect(result.requests[0]?.cycles[0]?.recipients[0]).toMatchObject({
      portalId: "portal-1",
      status: "sent",
      submittedAt: null,
    });
    expect(result.requests[0]?.cycles[1]).toMatchObject({
      campaignId: "campaign-older",
      submittedCount: 1,
    });
    expect(result.requests[0]?.cycles[1]?.recipients[0]).toMatchObject({
      answerPreview: "Older cycle response",
      answerPrompt: "What changed?",
      answerSource: "response",
      portalId: "portal-1",
      status: "submitted",
      submittedAt: "2026-05-02T12:00:00.000Z",
    });
  });

  it("returns immediately when no request templates exist", async () => {
    loadAcceleratorQuestionnaireTemplatesMock.mockResolvedValue([]);
    loadFounderNotificationCampaignRecordsMock.mockResolvedValue([]);

    const db = createSupabaseMock(() => {
      throw new Error("request workspace should not hit Supabase when no request templates exist");
    });

    const { loadAcceleratorRequestWorkspace } = await import("@/lib/accelerator/request-workspace");
    const result = await loadAcceleratorRequestWorkspace({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(result.requests).toEqual([]);
    expect(result.founders).toHaveLength(1);
    expect(loadFounderNotificationCampaignDeliveriesMock).not.toHaveBeenCalled();
    expect(db.queries).toHaveLength(0);
  });

  it("skips portal and delivery hydration when no request-linked campaign runs exist", async () => {
    loadFounderNotificationCampaignRecordsMock.mockResolvedValue([
      {
        id: "campaign-generic",
        purpose: "context_refresh",
        status: "scheduled",
        subject: "Context refresh",
        createdAt: "2026-05-07T10:00:00.000Z",
        updatedAt: "2026-05-07T10:00:00.000Z",
        scheduledAt: "2026-05-08T09:00:00.000Z",
        sentAt: null,
        targetPortalIds: ["portal-1"],
        metadata: {},
      },
    ]);

    const db = createSupabaseMock(() => {
      throw new Error("request workspace should not query portals when no request-linked runs exist");
    });

    const { loadAcceleratorRequestWorkspace } = await import("@/lib/accelerator/request-workspace");
    const result = await loadAcceleratorRequestWorkspace({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(result.requests).toHaveLength(1);
    expect(result.requests[0]).toMatchObject({
      recipientCount: 1,
      campaignTemplateId: null,
      cycles: [],
    });
    expect(loadFounderNotificationCampaignDeliveriesMock).not.toHaveBeenCalled();
    expect(db.queries).toHaveLength(0);
  });
});
