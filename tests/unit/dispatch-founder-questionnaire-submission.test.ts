import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

const { dispatchFounderProfileMutationMock } = vi.hoisted(() => ({
  dispatchFounderProfileMutationMock: vi.fn(),
}));

const {
  ensureAcceleratorRecordIdentityLinkMock,
  parseAcceleratorPublishedSnapshotMock,
  recordAcceleratorRecordEvidenceMock,
} = vi.hoisted(() => ({
  ensureAcceleratorRecordIdentityLinkMock: vi.fn(),
  parseAcceleratorPublishedSnapshotMock: vi.fn(),
  recordAcceleratorRecordEvidenceMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-profile-mutation", () => ({
  dispatchFounderProfileMutation: dispatchFounderProfileMutationMock,
}));

vi.mock("@/lib/accelerator/published-snapshot", () => ({
  parseAcceleratorPublishedSnapshot: parseAcceleratorPublishedSnapshotMock,
}));

vi.mock("@/lib/accelerator/records/service", () => ({
  ensureAcceleratorRecordIdentityLink: ensureAcceleratorRecordIdentityLinkMock,
  recordAcceleratorRecordEvidence: recordAcceleratorRecordEvidenceMock,
}));

function buildStructuredQuestionnaire() {
  return {
    id: "questionnaire-1",
    title: "Quarterly founder check-in",
    description: null,
    sections: [{
      id: "section-1",
      title: "Updates",
      description: null,
      blocks: [
        {
          id: "traction_update",
          kind: "question" as const,
          field: {
            id: "traction_update",
            label: "What changed in traction?",
            helpText: null,
            type: "text" as const,
            required: true,
            options: [],
            saveTarget: {
              kind: "mapped_field" as const,
              draftKey: "startupOneLiner" as const,
            },
          },
        },
        {
          id: "asks",
          kind: "question" as const,
          field: {
            id: "asks",
            label: "Who do you want to meet?",
            helpText: null,
            type: "multi_select" as const,
            required: false,
            options: [
              { id: "investors", label: "Investors" },
              { id: "customers", label: "Customers" },
            ],
            saveTarget: {
              kind: "custom_questionnaire_field" as const,
              fieldKey: "asks",
            },
          },
        },
      ],
    }],
    questions: [
      {
        id: "traction_update",
        label: "What changed in traction?",
        helpText: null,
        type: "text" as const,
        required: true,
        options: [],
        saveTarget: {
          kind: "mapped_field" as const,
          draftKey: "startupOneLiner" as const,
        },
      },
      {
        id: "asks",
        label: "Who do you want to meet?",
        helpText: null,
        type: "multi_select" as const,
        required: false,
        options: [
          { id: "investors", label: "Investors" },
          { id: "customers", label: "Customers" },
        ],
        saveTarget: {
          kind: "custom_questionnaire_field" as const,
          fieldKey: "asks",
        },
      },
    ],
  };
}

describe("dispatch founder questionnaire submission", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    ensureAcceleratorRecordIdentityLinkMock.mockResolvedValue({
      founderId: "founder-1",
      ventureId: "venture-1",
    });
    parseAcceleratorPublishedSnapshotMock.mockReturnValue({
      acceleratorDataPack: buildBfnSamplePortalDataPack(),
    });
    recordAcceleratorRecordEvidenceMock.mockResolvedValue({
      id: "evidence-1",
    });
    dispatchFounderProfileMutationMock.mockResolvedValue({
      nextProfile: {
        startupOneLiner: "Signed three paid pilots.",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["venture.oneLiner"],
      updatedAt: "2026-05-06T12:10:00.000Z",
      eventId: "evt-1",
      eventIds: ["evt-1"],
    });
  });

  it("writes a fresh latest response, clears drafts, and adds immutable answer snapshots to the event payload", async () => {
    const randomUuidSpy = vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue("response-new");
    const dataPack = buildBfnSamplePortalDataPack();
    const context = {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: {
          ...dataPack,
          questionnaires: {
            drafts: [
              {
                requestId: "request-1",
                campaignId: "campaign-1",
                questionnaireId: "questionnaire-1",
                updatedAt: "2026-05-06T12:05:00.000Z",
                answers: {
                  traction_update: "Signed two pilots.",
                },
              },
            ],
            responses: [
              {
                id: "response-old",
                requestId: "request-1",
                campaignId: "campaign-1",
                questionnaireId: "questionnaire-1",
                submissionChannel: "portal",
                submittedAt: "2026-05-05T09:00:00.000Z",
                answers: {
                  traction_update: "Signed one pilot.",
                  asks: ["investors"],
                },
                customFieldAnswers: {
                  asks: ["investors"],
                },
                submittedByActorId: "user-1",
                submittedByActorType: "founder",
              },
            ],
          },
        },
        portfolioState: null,
      },
      claimState: {
        founderClaimed: true,
        claimantParticipantId: "participant-1",
        claimantUserId: "user-1",
        claimantEmail: "naomi@example.com",
      },
    };

    const { dispatchFounderQuestionnaireSubmission } = await import("@/lib/accelerator/portfolio/dispatch-founder-questionnaire-submission");
    const result = await dispatchFounderQuestionnaireSubmission({
      db: {} as never,
      context: context as never,
      request: {
        id: "request-1",
        campaignId: "campaign-1",
        title: "Quarterly founder check-in",
      } as never,
      questionnaire: {
        ...buildStructuredQuestionnaire(),
      },
      answers: {
        traction_update: "Signed three paid pilots.",
        asks: ["customers"],
      },
      actorId: "user-1",
      actorType: "user",
      submittedByActorType: "founder",
      submissionChannel: "portal",
      at: "2026-05-06T12:10:00.000Z",
      metadata: {
        source: "founder_portal_questionnaire",
      },
    });

    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      eventType: "founder_questionnaire_submitted",
      actorId: "user-1",
      updates: {
        startupOneLiner: "Signed three paid pilots.",
      },
      additionalPatch: {
        questionnaires: {
          drafts: [],
          responses: [
            expect.objectContaining({
              id: "response-new",
              requestId: "request-1",
              campaignId: "campaign-1",
              questionnaireId: "questionnaire-1",
            }),
          ],
        },
      },
    }));

    const buildEventPayload = dispatchFounderProfileMutationMock.mock.calls[0]?.[0]?.buildEventPayload as ((args: {
      nextProfile: { startupOneLiner: string };
      startupName: string;
      changedCanonicalPaths: readonly string[];
    }) => Record<string, unknown>);

    expect(buildEventPayload({
      nextProfile: {
        startupOneLiner: "Signed three paid pilots.",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["venture.oneLiner"],
    })).toMatchObject({
      responseId: "response-new",
      requestId: "request-1",
      questionnaireId: "questionnaire-1",
      answerSnapshots: [
        {
          questionId: "traction_update",
          questionLabel: "What changed in traction?",
          answerLabel: "Signed three paid pilots.",
        },
        {
          questionId: "asks",
          questionLabel: "Who do you want to meet?",
          answerLabel: "Customers",
        },
      ],
    });

    expect(result.response.id).toBe("response-new");
    randomUuidSpy.mockRestore();
  });

  it("records answer text as plain evidence content so Ask can ground on individual responses", async () => {
    const randomUuidSpy = vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue("response-evidence");

    const { dispatchFounderQuestionnaireSubmission } = await import("@/lib/accelerator/portfolio/dispatch-founder-questionnaire-submission");
    await dispatchFounderQuestionnaireSubmission({
      db: {} as never,
      context: {
        portal: {
          id: "portal-1",
          tenant_id: "tenant-1",
          name: "Sora Health",
        },
        snapshot: {
          acceleratorDataPack: buildBfnSamplePortalDataPack(),
          portfolioState: null,
        },
      } as never,
      request: {
        id: "request-1",
        campaignId: "campaign-1",
        title: "Quarterly founder check-in",
      } as never,
      questionnaire: buildStructuredQuestionnaire(),
      answers: {
        traction_update: "Signed three paid pilots.",
        asks: ["customers"],
      },
      actorId: "user-1",
      actorType: "user",
      submittedByActorType: "founder",
      submissionChannel: "portal",
      at: "2026-05-06T12:10:00.000Z",
      metadata: {
        source: "founder_portal_questionnaire",
      },
    });

    expect(recordAcceleratorRecordEvidenceMock).toHaveBeenCalledWith(expect.objectContaining({
      sourceKind: "questionnaire_submission",
      sourceLabel: "Quarterly founder check-in",
      summary: "Founder completed Quarterly founder check-in.",
      contentText: [
        "Request: Quarterly founder check-in",
        "Questionnaire: Quarterly founder check-in",
        "Submitted at: 2026-05-06T12:10:00.000Z",
        "Question: What changed in traction?",
        "Answer: Signed three paid pilots.",
        "Question: Who do you want to meet?",
        "Answer: Customers",
      ].join("\n"),
    }));

    randomUuidSpy.mockRestore();
  });

  it("materializes request blocks into linked founder help request events and linked answers", async () => {
    const randomUuidSpy = vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue("response-with-request");
    dispatchFounderProfileMutationMock.mockResolvedValue({
      nextProfile: {
        startupOneLiner: "Signed three paid pilots.",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["venture.oneLiner"],
      updatedAt: "2026-05-06T12:20:00.000Z",
      eventId: "evt-questionnaire",
      eventIds: ["evt-questionnaire", "evt-help-request"],
    });

    const dataPack = buildBfnSamplePortalDataPack();
    const context = {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: dataPack,
        portfolioState: null,
      },
      claimState: {
        founderClaimed: true,
      },
    };

    const { dispatchFounderQuestionnaireSubmission } = await import("@/lib/accelerator/portfolio/dispatch-founder-questionnaire-submission");
    const result = await dispatchFounderQuestionnaireSubmission({
      db: {} as never,
      context: context as never,
      request: {
        id: "request-2",
        campaignId: "campaign-2",
        title: "Founder support intake",
        targetWidgetId: "venture_summary",
      } as never,
      questionnaire: {
        id: "questionnaire-2",
        title: "Founder support intake",
        description: "Tell the team what you need.",
        sections: [{
          id: "section-support",
          title: "Support",
          description: null,
          blocks: [{
            id: "support_request",
            kind: "request",
            title: "Need a warm introduction",
            description: "Share the exact intro you want.",
            requestPurpose: "founder_help_request",
            required: true,
            fields: [{
              id: "request_detail",
              label: "What kind of intro do you need?",
              helpText: null,
              type: "text",
              required: true,
              options: [],
              validation: null,
            }],
          }],
        }],
        questions: [],
        portalOnly: true,
      },
      answers: {
        support_request: {
          requestPurpose: "founder_help_request",
          requestTitle: "Need a warm introduction",
          requestDescription: "Share the exact intro you want.",
          answers: {
            request_detail: "Please connect us to Series A fintech investors in Toronto.",
          },
        },
      },
      actorId: "user-1",
      actorType: "user",
      submittedByActorType: "founder",
      submissionChannel: "portal",
      at: "2026-05-06T12:20:00.000Z",
      metadata: {
        source: "founder_portal_questionnaire",
      },
    });

    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      additionalEvents: [
        expect.objectContaining({
          eventType: "founder_requested_help",
          payload: expect.objectContaining({
            requestId: "questionnaire_request:response-with-request:support_request",
            questionnaireResponseId: "response-with-request",
            questionnaireBlockId: "support_request",
            requestTitle: "Need a warm introduction",
          }),
        }),
      ],
    }));

    expect(result.response.answers.support_request).toMatchObject({
      linkedRequestId: "questionnaire_request:response-with-request:support_request",
      linkedRequestEventId: "evt-help-request",
      status: "submitted",
    });
    randomUuidSpy.mockRestore();
  });
});
