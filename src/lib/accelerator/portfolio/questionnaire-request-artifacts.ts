import type {
  FounderQuestionnaireRequestAnswerValue,
  FounderQuestionnaireRequestBlock,
  FounderQuestionnaireResponse,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio/schema";

type RequestBlockAnswer = {
  block: FounderQuestionnaireRequestBlock;
  answer: FounderQuestionnaireRequestAnswerValue;
};

export type FounderQuestionnaireLinkedRequestArtifact = {
  answer: FounderQuestionnaireRequestAnswerValue;
  block: FounderQuestionnaireRequestBlock;
  requestId: string;
};

function buildLinkedRequestId(args: {
  blockId: string;
  responseId: string;
}) {
  return `questionnaire_request:${args.responseId}:${args.blockId}`;
}

function buildRequestActivitySummary(answer: FounderQuestionnaireRequestAnswerValue) {
  const title = answer.requestTitle.trim();
  const description = answer.requestDescription?.trim() ?? "";
  if (title && description) return `${title}: ${description}`;
  return title || description || "Founder submitted a help request.";
}

export function buildFounderQuestionnaireLinkedRequestArtifacts(args: {
  blocks: readonly RequestBlockAnswer[];
  response: FounderQuestionnaireResponse;
}) {
  return args.blocks.map((entry) => {
    const requestId = buildLinkedRequestId({
      blockId: entry.block.id,
      responseId: args.response.id,
    });

    return {
      block: entry.block,
      requestId,
      answer: {
        ...entry.answer,
        linkedRequestId: requestId,
        status: "submitted",
      } satisfies FounderQuestionnaireRequestAnswerValue,
    } satisfies FounderQuestionnaireLinkedRequestArtifact;
  });
}

export function applyFounderQuestionnaireLinkedRequestAnswers(args: {
  artifacts: readonly FounderQuestionnaireLinkedRequestArtifact[];
  response: FounderQuestionnaireResponse;
}) {
  if (args.artifacts.length === 0) return args.response;

  const responseAnswers = { ...args.response.answers };
  const customFieldAnswers = { ...args.response.customFieldAnswers };

  for (const artifact of args.artifacts) {
    responseAnswers[artifact.block.id] = artifact.answer;
    customFieldAnswers[artifact.block.id] = artifact.answer;
  }

  return {
    ...args.response,
    answers: responseAnswers,
    customFieldAnswers,
  } satisfies FounderQuestionnaireResponse;
}

export function attachFounderQuestionnaireLinkedRequestEventIds(args: {
  artifacts: readonly FounderQuestionnaireLinkedRequestArtifact[];
  response: FounderQuestionnaireResponse;
  requestEventIds: readonly (string | null)[];
}) {
  if (args.artifacts.length === 0) return args.response;

  const responseAnswers = { ...args.response.answers };
  const customFieldAnswers = { ...args.response.customFieldAnswers };

  args.artifacts.forEach((artifact, index) => {
    const linkedRequestEventId = args.requestEventIds[index] ?? null;
    const answer = {
      ...artifact.answer,
      linkedRequestEventId,
    } satisfies FounderQuestionnaireRequestAnswerValue;

    responseAnswers[artifact.block.id] = answer;
    customFieldAnswers[artifact.block.id] = answer;
  });

  return {
    ...args.response,
    answers: responseAnswers,
    customFieldAnswers,
  } satisfies FounderQuestionnaireResponse;
}

export function buildFounderQuestionnaireLinkedRequestEvents(args: {
  artifacts: readonly FounderQuestionnaireLinkedRequestArtifact[];
  parentRequest: PortfolioFounderRequest;
  questionnaireId: string;
  questionnaireTitle: string | null;
  responseId: string;
  submittedAt: string;
}) {
  return args.artifacts.map((artifact) => ({
    eventType: "founder_requested_help",
    payload: {
      requestId: artifact.requestId,
      purpose: "founder_help_request",
      status: "submitted",
      summary: buildRequestActivitySummary(artifact.answer),
      requestTitle: artifact.answer.requestTitle,
      requestDescription: artifact.answer.requestDescription,
      rationale: artifact.answer.requestDescription,
      answers: artifact.answer.answers,
      campaignId: args.parentRequest.campaignId,
      parentRequestId: args.parentRequest.id,
      parentRequestTitle: args.parentRequest.title,
      questionnaireId: args.questionnaireId,
      questionnaireTitle: args.questionnaireTitle,
      questionnaireResponseId: args.responseId,
      questionnaireBlockId: artifact.block.id,
      submittedAt: args.submittedAt,
      targetWidgetId: args.parentRequest.targetWidgetId ?? null,
    },
  }));
}
