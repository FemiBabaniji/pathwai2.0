import { describe, expect, it } from "vitest";
import { supportsDiscordQuestionnaireModal } from "@/lib/accelerator/discord-agent/interactions";
import { prepareFounderQuestionnaireSubmission } from "@/lib/accelerator/questionnaires";

describe("accelerator questionnaire runtime helpers", () => {
  it("round-trips stored request-block answers through submission preparation", () => {
    const questionnaire = {
      id: "questionnaire-1",
      title: "Founder help intake",
      description: "Collect support context.",
      portalOnly: true,
      questions: [],
      sections: [{
        id: "section-support",
        title: "Support",
        description: null,
        blocks: [{
          id: "support_request",
          kind: "request" as const,
          title: "Need help",
          description: "Tell the team what you need.",
          requestPurpose: "founder_help_request" as const,
          required: true,
          fields: [{
            id: "detail",
            label: "What do you need?",
            helpText: null,
            type: "text" as const,
            required: true,
            options: [],
            validation: null,
          }],
        }],
      }],
    };

    const prepared = prepareFounderQuestionnaireSubmission({
      questionnaire,
      answers: {
        support_request: {
          requestPurpose: "founder_help_request",
          requestTitle: "Need help",
          requestDescription: "Tell the team what you need.",
          answers: {
            detail: "We need introductions to Toronto fintech angels.",
          },
        },
      },
    });

    expect(prepared.validationErrors).toEqual([]);
    expect(prepared.answers.support_request).toMatchObject({
      requestTitle: "Need help",
      answers: {
        detail: "We need introductions to Toronto fintech angels.",
      },
    });
  });

  it("blocks Discord questionnaire modals for portal-only questionnaires", () => {
    expect(supportsDiscordQuestionnaireModal({
      id: "questionnaire-2",
      title: "Founder help intake",
      description: null,
      portalOnly: true,
      questions: [],
      sections: [{
        id: "section-support",
        title: "Support",
        description: null,
        blocks: [],
      }],
    })).toBe(false);
  });

  it("still allows Discord modals for short primitive-only questionnaires", () => {
    expect(supportsDiscordQuestionnaireModal({
      id: "questionnaire-3",
      title: "Weekly pulse",
      description: null,
      portalOnly: false,
      sections: [{
        id: "section-pulse",
        title: "Pulse",
        description: null,
        blocks: [],
      }],
      questions: [{
        id: "momentum",
        label: "What changed this week?",
        helpText: null,
        type: "textarea",
        required: true,
        options: [],
        saveTarget: {
          kind: "custom_questionnaire_field",
          fieldKey: "momentum",
        },
      }],
    })).toBe(true);
  });

  it("preserves upload metadata through questionnaire submission preparation", () => {
    const questionnaire = {
      id: "questionnaire-4",
      title: "Upload request",
      description: null,
      portalOnly: true,
      questions: [],
      sections: [{
        id: "section-docs",
        title: "Documents",
        description: null,
        blocks: [{
          id: "pitch_deck",
          kind: "upload" as const,
          label: "Upload your pitch deck",
          helpText: null,
          required: true,
          acceptedFileTypes: [".pdf"],
          maxFiles: 1,
        }],
      }],
    };

    const prepared = prepareFounderQuestionnaireSubmission({
      questionnaire,
      answers: {
        pitch_deck: [{
          fileRef: "file-1",
          fileName: "deck.pdf",
          contentType: "application/pdf",
          sizeBytes: 1024,
          storagePath: "founders/deck.pdf",
          thumbnailUrl: "https://example.com/thumb.png",
          thumbnailStoragePath: "thumbnails/deck.png",
          savedToDocuments: true,
          savedBucket: "documents",
        }],
      },
    });

    expect(prepared.validationErrors).toEqual([]);
    expect(prepared.answers.pitch_deck).toEqual([expect.objectContaining({
      fileRef: "file-1",
      fileName: "deck.pdf",
      contentType: "application/pdf",
      thumbnailUrl: "https://example.com/thumb.png",
      savedToDocuments: true,
      savedBucket: "documents",
    })]);
  });
});
