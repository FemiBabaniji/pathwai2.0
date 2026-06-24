import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

const { applyAtomicAcceleratorPortalMutationMock } = vi.hoisted(() => ({
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
}));
const { buildUpdatedAcceleratorPortalStateMock } = vi.hoisted(() => ({
  buildUpdatedAcceleratorPortalStateMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  buildUpdatedAcceleratorPortalState: buildUpdatedAcceleratorPortalStateMock,
  buildUpdatedAcceleratorPortalStateWriteBundle: buildUpdatedAcceleratorPortalStateMock,
}));

describe("dispatch founder questionnaire draft", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    buildUpdatedAcceleratorPortalStateMock.mockReturnValue({
      portalState: {
        vertical: "accelerator",
      },
      portalStateGated: {
        vertical: "accelerator",
      },
    });
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: [],
      jobs: [],
    });
  });

  it("persists questionnaire drafts through the atomic portal mutation path and emits draft-saved telemetry", async () => {
    const context = {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        portfolioState: null,
      },
      claimState: {
        founderClaimed: true,
        claimantParticipantId: "participant-1",
        claimantUserId: "user-1",
        claimantEmail: "naomi@example.com",
      },
    };

    const { dispatchFounderQuestionnaireDraft } = await import("@/lib/accelerator/portfolio/dispatch-founder-questionnaire-draft");
    const result = await dispatchFounderQuestionnaireDraft({
      db: {} as never,
      context: context as never,
      request: {
        id: "request-1",
        campaignId: "campaign-1",
      } as never,
      questionnaire: {
        id: "questionnaire-1",
        title: "Quarterly founder check-in",
        description: null,
        sections: [],
        questions: [
          {
            id: "traction_update",
            label: "What changed in traction?",
            helpText: null,
            type: "text",
            required: true,
            options: [],
            saveTarget: {
              kind: "mapped_field",
              draftKey: "startupOneLiner",
            },
          },
        ],
      },
      answers: {
        traction_update: "Signed three paid pilots.",
      },
      at: "2026-05-06T12:05:00.000Z",
      metadata: {
        source: "founder_portal_questionnaire_draft",
      },
    });

    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalledWith(expect.objectContaining({
      patch: {
        questionnaires: {
          drafts: [
            expect.objectContaining({
              requestId: "request-1",
              campaignId: "campaign-1",
              questionnaireId: "questionnaire-1",
              updatedAt: "2026-05-06T12:05:00.000Z",
              answers: {
                traction_update: "Signed three paid pilots.",
              },
              metadata: expect.objectContaining({
                acceleratorPortalBlockStreamVersion: 1,
                acceleratorPortalBlockStream: expect.objectContaining({
                  streamKind: "questionnaire_draft",
                }),
                questionnaireBlockString: expect.stringContaining("qblk:v1:0001:question:traction_update"),
                questionnaireBlockTokenStream: expect.objectContaining({
                  status: "draft",
                }),
              }),
            }),
          ],
        },
      },
      updateSource: "founder_portal_update",
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalState: {
        vertical: "accelerator",
      },
      events: [
        expect.objectContaining({
          eventType: "founder_questionnaire_draft_saved",
          payload: expect.objectContaining({
            requestId: "request-1",
            campaignId: "campaign-1",
            questionnaireId: "questionnaire-1",
            requestTitle: "Quarterly founder check-in",
            questionnaireTitle: "Quarterly founder check-in",
            updatedAt: "2026-05-06T12:05:00.000Z",
            answerCount: 1,
            blockTokenStream: expect.objectContaining({
              status: "draft",
              blockString: expect.stringContaining("qblk:v1:0001:question:traction_update"),
            }),
            portalBlockStream: expect.objectContaining({
              blockString: expect.stringContaining("pblk:v1:0001:questionnaire_block"),
            }),
          }),
        }),
      ],
    }));
    expect(result.draft).toMatchObject({
      requestId: "request-1",
      campaignId: "campaign-1",
      questionnaireId: "questionnaire-1",
      updatedAt: "2026-05-06T12:05:00.000Z",
      answers: {
        traction_update: "Signed three paid pilots.",
      },
      metadata: {
        source: "founder_portal_questionnaire_draft",
        acceleratorPortalBlockStreamVersion: 1,
        acceleratorPortalBlockStream: expect.objectContaining({
          streamKind: "questionnaire_draft",
        }),
        questionnaireBlockString: expect.stringContaining("qblk:v1:0001:question:traction_update"),
        questionnaireBlockTokenStream: expect.objectContaining({
          status: "draft",
        }),
      },
    });
  });

  it("clears the persisted draft when every answer is removed", async () => {
    const context = {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: {
          ...buildBfnSamplePortalDataPack(),
          questionnaires: {
            drafts: [
              {
                requestId: "request-1",
                campaignId: "campaign-1",
                questionnaireId: "questionnaire-1",
                updatedAt: "2026-05-06T12:00:00.000Z",
                answers: {
                  traction_update: "Existing draft",
                },
              },
            ],
            responses: [],
          },
        },
        portfolioState: null,
      },
    };

    const { dispatchFounderQuestionnaireDraft } = await import("@/lib/accelerator/portfolio/dispatch-founder-questionnaire-draft");
    const result = await dispatchFounderQuestionnaireDraft({
      db: {} as never,
      context: context as never,
      request: {
        id: "request-1",
        campaignId: "campaign-1",
      } as never,
      questionnaire: {
        id: "questionnaire-1",
        title: "Quarterly founder check-in",
        description: null,
        sections: [],
        questions: [
          {
            id: "traction_update",
            label: "What changed in traction?",
            helpText: null,
            type: "text",
            required: true,
            options: [],
            saveTarget: {
              kind: "mapped_field",
              draftKey: "startupOneLiner",
            },
          },
        ],
      },
      answers: {
        traction_update: "   ",
      },
      at: "2026-05-06T12:10:00.000Z",
      metadata: {
        source: "founder_portal_questionnaire_draft",
      },
    });

    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalledWith(expect.objectContaining({
      patch: {
        questionnaires: {
          drafts: [],
        },
      },
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      events: [],
    }));
    expect(result.draft).toBeNull();
  });
});
