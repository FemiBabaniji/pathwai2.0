import { describe, expect, it } from "vitest";
import { buildRequestCards } from "@/components/accelerator/shell/editorial-control/request-inbox-model";
import type { PortfolioFounderRequest } from "@/lib/accelerator/portfolio";

function buildRequest(overrides?: Partial<PortfolioFounderRequest>): PortfolioFounderRequest {
  return {
    id: "request-1",
    campaignId: null,
    questionnaireId: "questionnaire-1",
    purpose: "update_request",
    title: "Investor diligence request",
    description: "Share the latest materials for review.",
    status: "requested",
    createdAt: "2026-05-10T12:00:00.000Z",
    dueAt: "2026-05-20T12:00:00.000Z",
    targetWidgetId: null,
    suggestedKind: "update",
    suggestedVisibilityScope: "publishable_to_portal",
    requestEventType: null,
    rationale: null,
    submissionId: null,
    proposalId: null,
    questionnaire: {
      id: "questionnaire-1",
      title: "Upload your latest investor deck",
      description: "Share the version the team should review.",
      portalOnly: true,
      questions: [],
      sections: [{
        id: "section-documents",
        title: "Documents",
        description: null,
        blocks: [{
          id: "latest_deck",
          kind: "upload",
          label: "Latest investor deck",
          helpText: "Upload the current deck as a PDF or presentation file.",
          required: true,
          acceptedFileTypes: ["pdf", "ppt", "pptx"],
          maxFiles: 1,
        }],
      }],
    },
    latestQuestionnaireDraft: null,
    latestQuestionnaireResponse: null,
    ...overrides,
  };
}

describe("request inbox model", () => {
  it("labels upload-only questionnaires as document requests", () => {
    const [card] = buildRequestCards([{
      request: buildRequest(),
      draft: null,
      progress: 0,
      displayStatus: "requested",
    }]);

    expect(card).toMatchObject({
      kindLabel: "Document",
      cadenceDetail: "Document request",
      questionCount: 1,
      requiredCount: 1,
    });
  });
});
