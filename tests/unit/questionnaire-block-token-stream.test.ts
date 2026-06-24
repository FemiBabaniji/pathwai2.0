import { describe, expect, it } from "vitest";
import { buildAcceleratorQuestionnaireContext } from "@/lib/accelerator/assistant/questionnaire-context";
import {
  buildFounderQuestionnaireBlockTokenPacket,
  buildFounderQuestionnaireDefinitionFromBlockTokenPacket,
  mergeFounderQuestionnaireBlockTokenMetadata,
  readFounderQuestionnaireBlockTokenKnowledgeLines,
  readFounderQuestionnaireBlockTokenPacketFromMetadata,
} from "@/lib/accelerator/questionnaires/block-token-stream";

function buildQuestionnaire() {
  return {
    id: "questionnaire-1",
    title: "Founder support intake",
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
          id: "support_request",
          kind: "request" as const,
          title: "Need a warm introduction",
          description: "Share the exact intro you want.",
          requestPurpose: "founder_help_request" as const,
          required: true,
          fields: [{
            id: "request_detail",
            label: "What kind of intro do you need?",
            helpText: null,
            type: "text" as const,
            required: true,
            options: [],
            validation: null,
          }],
        },
      ],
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

describe("questionnaire block token stream", () => {
  it("serializes questionnaire blocks and request fields into ordered tokens", () => {
    const packet = buildFounderQuestionnaireBlockTokenPacket({
      questionnaire: buildQuestionnaire(),
      answers: {
        traction_update: "Signed three paid pilots.",
        support_request: {
          requestPurpose: "founder_help_request",
          requestTitle: "Need a warm introduction",
          requestDescription: "Share the exact intro you want.",
          answers: {
            request_detail: "Connect us to Series A fintech investors.",
          },
        },
      },
      status: "submitted",
      requestId: "request-1",
      campaignId: "campaign-1",
      generatedAt: "2026-05-06T12:10:00.000Z",
    });

    expect(packet).toMatchObject({
      schema: "accelerator.questionnaire.block_token_stream",
      version: 1,
      status: "submitted",
      questionnaireId: "questionnaire-1",
      requestId: "request-1",
      campaignId: "campaign-1",
    });
    expect(packet.tokens.map((token) => token.kind)).toEqual(["question", "request", "request_field"]);
    expect(packet.tokens[0]).toMatchObject({
      token: "qblk:v1:0001:question:traction_update",
      blockId: "traction_update",
      label: "What changed in traction?",
      answerLabel: "Signed three paid pilots.",
    });
    expect(packet.tokens[2]).toMatchObject({
      token: "qblk:v1:0003:request_field:support_request:request_detail",
      parentBlockId: "support_request",
      answerRef: "support_request.request_detail",
      answerLabel: "Connect us to Series A fintech investors.",
    });
    expect(packet.blockString).toContain("qblk:v1:0002:request:support_request");
  });

  it("round-trips through metadata and rebuilds a questionnaire definition", () => {
    const packet = buildFounderQuestionnaireBlockTokenPacket({
      questionnaire: buildQuestionnaire(),
      answers: {
        traction_update: "Signed three paid pilots.",
      },
      status: "draft",
    });
    const metadata = mergeFounderQuestionnaireBlockTokenMetadata({ source: "test" }, packet);
    const storedPacket = readFounderQuestionnaireBlockTokenPacketFromMetadata(metadata);

    expect(storedPacket?.tokens).toHaveLength(3);
    expect(readFounderQuestionnaireBlockTokenKnowledgeLines(metadata)).toEqual([
      "- What changed in traction?: Signed three paid pilots. (qblk:v1:0001:question:traction_update)",
    ]);

    const rebuilt = buildFounderQuestionnaireDefinitionFromBlockTokenPacket(packet);
    expect(rebuilt.sections[0]?.blocks.map((block) => block.kind)).toEqual(["question", "request"]);
    expect(rebuilt.questions[0]?.id).toBe("traction_update");
    expect(rebuilt.portalOnly).toBe(true);
  });

  it("lets assistant questionnaire context ingest tokenized record metadata", () => {
    const packet = buildFounderQuestionnaireBlockTokenPacket({
      questionnaire: buildQuestionnaire(),
      answers: {
        traction_update: "Signed three paid pilots.",
      },
      status: "submitted",
    });
    const metadata = mergeFounderQuestionnaireBlockTokenMetadata({ requestTitle: "Weekly update" }, packet);
    const context = buildAcceleratorQuestionnaireContext({
      questionnaires: {
        drafts: [],
        responses: [{
          id: "response-1",
          campaignId: "campaign-1",
          requestId: "request-1",
          questionnaireId: "questionnaire-1",
          submissionChannel: "portal",
          submittedAt: "2026-05-06T12:10:00.000Z",
          answers: {
            traction_update: "Signed three paid pilots.",
          },
          customFieldAnswers: {},
          submittedByActorId: "user-1",
          submittedByActorType: "founder",
          metadata,
        }],
      },
    } as never);

    expect(context).toContain("Weekly update");
    expect(context).toContain("qblk:v1:0001:question:traction_update");
    expect(context).toContain("What changed in traction?: Signed three paid pilots.");
  });
});
