import { describe, expect, it } from "vitest";
import {
  normalizeFounderQuestionnaireDrafts,
  normalizeFounderQuestionnaireResponses,
  readFounderQuestionnaireProfileFromPortalState,
} from "@/lib/accelerator/questionnaires";

describe("questionnaire helpers", () => {
  it("drops invalid stored answer shapes while preserving normalized questionnaire drafts and responses", () => {
    expect(normalizeFounderQuestionnaireDrafts([
      {
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        updatedAt: "2026-05-06T12:00:00.000Z",
        answers: {
          traction_update: " Signed three paid pilots. ",
          invalid_object: { nope: true },
          invalid_number: Number.NaN,
          valid_list: [" Customers ", "", null],
          empty_list: [],
        },
      },
    ])).toEqual([
      {
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        updatedAt: "2026-05-06T12:00:00.000Z",
        answers: {
          traction_update: "Signed three paid pilots.",
          valid_list: ["Customers"],
          empty_list: null,
        },
      },
    ]);

    expect(normalizeFounderQuestionnaireResponses([
      {
        id: "response-1",
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        submissionChannel: "portal",
        submittedAt: "2026-05-06T12:30:00.000Z",
        answers: {
          confidence: 8,
          invalid: { nope: true },
          blank: "   ",
        },
        customFieldAnswers: {
          asks: ["Investors", "  "],
        },
        submittedByActorType: "founder",
      },
    ])).toEqual([
      {
        id: "response-1",
        requestId: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        submissionChannel: "portal",
        submittedAt: "2026-05-06T12:30:00.000Z",
        answers: {
          confidence: 8,
          blank: null,
        },
        customFieldAnswers: {
          asks: ["Investors"],
        },
        submittedByActorId: null,
        submittedByActorType: "founder",
      },
    ]);
  });

  it("reads a normalized questionnaire profile directly from portal state", () => {
    expect(readFounderQuestionnaireProfileFromPortalState({
      acceleratorDataPack: {
        questionnaires: {
          drafts: [
            {
              requestId: "request-1",
              campaignId: "campaign-1",
              questionnaireId: "questionnaire-1",
              updatedAt: "2026-05-06T12:00:00.000Z",
              answers: {
                traction_update: "Draft update",
              },
            },
          ],
          responses: [
            {
              id: "response-1",
              requestId: "request-1",
              campaignId: "campaign-1",
              questionnaireId: "questionnaire-1",
              submissionChannel: "portal",
              submittedAt: "2026-05-06T12:30:00.000Z",
              answers: {
                traction_update: "Submitted update",
              },
              customFieldAnswers: {},
              submittedByActorType: "founder",
            },
          ],
        },
      },
    })).toEqual({
      drafts: [
        {
          requestId: "request-1",
          campaignId: "campaign-1",
          questionnaireId: "questionnaire-1",
          updatedAt: "2026-05-06T12:00:00.000Z",
          answers: {
            traction_update: "Draft update",
          },
        },
      ],
      responses: [
        {
          id: "response-1",
          requestId: "request-1",
          campaignId: "campaign-1",
          questionnaireId: "questionnaire-1",
          submissionChannel: "portal",
          submittedAt: "2026-05-06T12:30:00.000Z",
          answers: {
            traction_update: "Submitted update",
          },
          customFieldAnswers: {},
          submittedByActorId: null,
          submittedByActorType: "founder",
        },
      ],
    });
  });
});
