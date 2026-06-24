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

function buildQuestionnaire() {
  return {
    id: "questionnaire-1",
    title: "Quarterly founder check-in",
    description: null,
    sections: [{
      id: "section-1",
      title: "Updates",
      description: null,
      blocks: [{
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
      }],
    }],
    questions: [{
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
    }],
  };
}

describe("dispatch founder questionnaire block token stream", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    parseAcceleratorPublishedSnapshotMock.mockReturnValue(null);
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

  it("stores submitted questionnaire blocks as a portal metadata token stream", async () => {
    const randomUuidSpy = vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue("response-token");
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
      questionnaire: buildQuestionnaire(),
      answers: {
        traction_update: "Signed three paid pilots.",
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
      additionalPatch: {
        questionnaires: {
          drafts: [],
          responses: [
            expect.objectContaining({
              id: "response-token",
              metadata: expect.objectContaining({
                acceleratorPortalBlockStreamVersion: 1,
                acceleratorPortalBlockStream: expect.objectContaining({
                  streamKind: "questionnaire_response",
                  headHash: expect.any(String),
                }),
                questionnaireBlockString: expect.stringContaining("qblk:v1:0001:question:traction_update"),
                questionnaireBlockTokenStream: expect.objectContaining({
                  status: "submitted",
                  tokens: [
                    expect.objectContaining({
                      blockId: "traction_update",
                      answerLabel: "Signed three paid pilots.",
                    }),
                  ],
                }),
              }),
            }),
          ],
        },
      },
    }));

    const buildEventPayload = dispatchFounderProfileMutationMock.mock.calls[0]?.[0]?.buildEventPayload as ((args: {
      changedCanonicalPaths: readonly string[];
    }) => Record<string, unknown>);
    expect(buildEventPayload({ changedCanonicalPaths: [] })).toMatchObject({
      blockTokenStream: expect.objectContaining({
        blockString: expect.stringContaining("qblk:v1:0001:question:traction_update"),
      }),
      portalBlockStream: expect.objectContaining({
        blockString: expect.stringContaining("pblk:v1:0001:questionnaire_block"),
      }),
    });
    randomUuidSpy.mockRestore();
  });
});
