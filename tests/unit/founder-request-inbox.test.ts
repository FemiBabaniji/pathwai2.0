import { describe, expect, it } from "vitest";
import { buildFounderRequestInbox } from "@/lib/accelerator/founder-portal-session-request-inbox";

describe("founder request inbox", () => {
  it("surfaces questionnaire request blocks as linked founder help requests", () => {
    const questionnaire = {
      id: "questionnaire-1",
      title: "Founder support check-in",
      description: "Share what you need.",
      questions: [],
      portalOnly: true,
      sections: [{
        id: "section-support",
        title: "Support",
        description: null,
        blocks: [{
          id: "support_request",
          kind: "request" as const,
          title: "Need help",
          description: "Tell the team where you need support.",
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

    const response = {
      id: "response-1",
      campaignId: "campaign-1",
      requestId: "parent-request-1",
      questionnaireId: "questionnaire-1",
      submissionChannel: "portal" as const,
      submittedAt: "2026-05-13T15:00:00.000Z",
      submittedByActorId: "founder-1",
      submittedByActorType: "founder" as const,
      answers: {
        support_request: {
          requestPurpose: "founder_help_request" as const,
          requestTitle: "Need introductions",
          requestDescription: "Warm intros to Toronto fintech angels.",
          answers: {
            detail: "Warm intros to Toronto fintech angels.",
          },
          linkedRequestId: "questionnaire_request:response-1:support_request",
          linkedRequestEventId: "event-help-1",
          status: "submitted" as const,
        },
      },
      customFieldAnswers: {
        support_request: {
          requestPurpose: "founder_help_request" as const,
          requestTitle: "Need introductions",
          requestDescription: "Warm intros to Toronto fintech angels.",
          answers: {
            detail: "Warm intros to Toronto fintech angels.",
          },
          linkedRequestId: "questionnaire_request:response-1:support_request",
          linkedRequestEventId: "event-help-1",
          status: "submitted" as const,
        },
      },
    };

    const inbox = buildFounderRequestInbox({
      events: [{
        id: "event-help-1",
        eventType: "founder_requested_help",
        createdAt: "2026-05-13T15:00:01.000Z",
        payload: {
          requestId: "questionnaire_request:response-1:support_request",
          campaignId: "campaign-1",
          questionnaireId: "questionnaire-1",
          questionnaireTitle: "Founder support check-in",
          requestTitle: "Need introductions",
          requestDescription: "Warm intros to Toronto fintech angels.",
          status: "submitted",
          questionnaire,
        },
      }],
      proposals: [],
      submissions: [],
      questionnaireDrafts: [],
      questionnaireResponses: [response],
      activeProposal: null,
      activeContextSubmission: null,
    });

    expect(inbox).toHaveLength(1);
    expect(inbox[0]).toMatchObject({
      id: "questionnaire_request:response-1:support_request",
      purpose: "founder_help_request",
      questionnaireId: "questionnaire-1",
      status: "submitted",
      title: "Need introductions",
      description: "Warm intros to Toronto fintech angels.",
    });
    expect(inbox[0]?.latestQuestionnaireResponse?.id).toBe("response-1");
  });
});
