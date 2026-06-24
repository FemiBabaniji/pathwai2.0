import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const {
  loadAcceleratorPortalIntakeReviewsMock,
  loadFounderNotificationCampaignRecordsMock,
  loadAcceleratorQuestionnaireTemplatesMock,
  buildDefaultAcceleratorQuestionnaireTemplatesMock,
  mergeAcceleratorQuestionnaireTemplatesWithDefaultsMock,
  selectLivePublicIntakeQuestionnaireTemplateMock,
} = vi.hoisted(() => ({
  loadAcceleratorPortalIntakeReviewsMock: vi.fn(),
  loadFounderNotificationCampaignRecordsMock: vi.fn(),
  loadAcceleratorQuestionnaireTemplatesMock: vi.fn(),
  buildDefaultAcceleratorQuestionnaireTemplatesMock: vi.fn(),
  mergeAcceleratorQuestionnaireTemplatesWithDefaultsMock: vi.fn(),
  selectLivePublicIntakeQuestionnaireTemplateMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/intake-review", () => ({
  loadAcceleratorPortalIntakeReviews: loadAcceleratorPortalIntakeReviewsMock,
}));

vi.mock("@/lib/accelerator/notifications/founder-campaign-records", () => ({
  loadFounderNotificationCampaignRecords: loadFounderNotificationCampaignRecordsMock,
}));

vi.mock("@/lib/accelerator/questionnaire-templates", () => ({
  loadAcceleratorQuestionnaireTemplates: loadAcceleratorQuestionnaireTemplatesMock,
  buildDefaultAcceleratorQuestionnaireTemplates: buildDefaultAcceleratorQuestionnaireTemplatesMock,
  mergeAcceleratorQuestionnaireTemplatesWithDefaults: mergeAcceleratorQuestionnaireTemplatesWithDefaultsMock,
  selectLivePublicIntakeQuestionnaireTemplate: selectLivePublicIntakeQuestionnaireTemplateMock,
}));

describe("questionnaire workspace", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    const template = {
      id: "questionnaire-1",
      questionnaireSlug: "weekly-pulse",
      title: "Weekly pulse",
      description: "Share the latest founder update.",
      kind: "recurring_check_in",
      deliveryMode: "portal_request",
      status: "live",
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
    };

    loadAcceleratorQuestionnaireTemplatesMock.mockResolvedValue([template]);
    buildDefaultAcceleratorQuestionnaireTemplatesMock.mockReturnValue([]);
    mergeAcceleratorQuestionnaireTemplatesWithDefaultsMock.mockReturnValue([template]);
    selectLivePublicIntakeQuestionnaireTemplateMock.mockReturnValue(null);
    loadAcceleratorPortalIntakeReviewsMock.mockResolvedValue([]);
    loadFounderNotificationCampaignRecordsMock.mockResolvedValue([
      {
        id: "campaign-1",
        purpose: "update_request",
        status: "sent",
        targetPortalIds: ["portal-1"],
        createdAt: "2026-05-05T10:00:00.000Z",
        updatedAt: "2026-05-05T10:00:00.000Z",
        sentAt: "2026-05-05T10:05:00.000Z",
        scheduledAt: "2026-05-05T10:00:00.000Z",
        metadata: {
          questionnaireTemplateId: "questionnaire-1",
          questionnaireTemplateSlug: "weekly-pulse",
          action: "send",
        },
      },
    ]);
  });

  it("ignores persisted drafts when computing submitted response metrics", async () => {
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

      return { data: null, error: null };
    });

    const { loadAcceleratorQuestionnaireWorkspace } = await import("@/lib/accelerator/questionnaire-workspace");
    const result = await loadAcceleratorQuestionnaireWorkspace({
      db: db as never,
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
    });

    expect(result.templates).toHaveLength(1);
    expect(result.templates[0]?.responseSummary).toMatchObject({
      responded: 0,
      pending: 1,
      total: 1,
    });
    expect(result.templates[0]?.responseRows[0]).toMatchObject({
      portalId: "portal-1",
      status: "pending",
      latestAnswerAt: null,
    });
  });

  it("keeps portal request responses scoped to the matching campaign cycle", async () => {
    loadFounderNotificationCampaignRecordsMock.mockResolvedValue([
      {
        id: "campaign-older",
        purpose: "update_request",
        status: "sent",
        targetPortalIds: ["portal-1"],
        createdAt: "2026-05-01T10:00:00.000Z",
        updatedAt: "2026-05-01T10:00:00.000Z",
        sentAt: "2026-05-01T10:05:00.000Z",
        scheduledAt: "2026-05-01T10:00:00.000Z",
        metadata: {
          questionnaireTemplateId: "questionnaire-1",
          questionnaireTemplateSlug: "weekly-pulse",
          action: "send",
        },
      },
      {
        id: "campaign-newer",
        purpose: "update_request",
        status: "sent",
        targetPortalIds: ["portal-1"],
        createdAt: "2026-05-05T10:00:00.000Z",
        updatedAt: "2026-05-05T10:00:00.000Z",
        sentAt: "2026-05-05T10:05:00.000Z",
        scheduledAt: "2026-05-05T10:00:00.000Z",
        metadata: {
          questionnaireTemplateId: "questionnaire-1",
          action: "send",
        },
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
                      metadata: {
                        founderName: "Naomi Clarke",
                      },
                    },
                  ],
                },
              },
            },
          }],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { loadAcceleratorQuestionnaireWorkspace } = await import("@/lib/accelerator/questionnaire-workspace");
    const result = await loadAcceleratorQuestionnaireWorkspace({
      db: db as never,
      tenantId: "tenant-1",
      tenantSlug: "bfn-uoft",
    });

    expect(result.templates).toHaveLength(1);
    expect(result.templates[0]?.responseSummary).toMatchObject({
      responded: 1,
      pending: 1,
      total: 2,
    });

    const rowsById = new Map(result.templates[0]?.responseRows.map((row) => [row.id, row]));
    expect(rowsById.get("campaign-older:portal-1")).toMatchObject({
      status: "submitted",
      founderName: "Naomi Clarke",
      latestAnswerAt: "2026-05-02T12:00:00.000Z",
    });
    expect(rowsById.get("campaign-newer:portal-1")).toMatchObject({
      status: "pending",
      latestAnswerAt: null,
    });
  });
});
