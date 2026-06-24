import type { SupabaseClient } from "@supabase/supabase-js";
import { buildFounderProfileDraft, type FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  buildFounderQuestionnaireAnswerSnapshots,
  buildFounderQuestionnaireBlockTokenPacket,
  buildFounderQuestionnaireEvidenceText,
  mergeFounderQuestionnaireBlockTokenMetadata,
  prepareFounderQuestionnaireSubmission,
  removeFounderQuestionnaireDraft,
  upsertFounderQuestionnaireResponse,
} from "@/lib/accelerator/questionnaires";
import { dispatchFounderProfileMutation } from "@/lib/accelerator/portfolio/dispatch-founder-profile-mutation";
import {
  ensureAcceleratorRecordIdentityLink,
  recordAcceleratorRecordEvidence,
} from "@/lib/accelerator/records/service";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import type {
  FounderQuestionnaireDefinition,
  FounderQuestionnaireResponse,
  FounderQuestionnaireSubmissionChannel,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio/schema";
import {
  buildAcceleratorQuestionnairePortalBlockStream,
  mergeAcceleratorPortalBlockStreamMetadata,
} from "@/lib/accelerator/portal-block-stream";
import type { AcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import {
  createProductionSupabasePrimitiveRunStore,
  createBestEffortSupabaseWorkflowRunStore,
  resolveProductionAcceleratorPrimitiveRecordingMode,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveActorClass,
} from "@/lib/accelerator/primitives";
import { revalidateAcceleratorPrimitiveCacheTags } from "@/lib/server/next-data-cache";
import {
  applyFounderQuestionnaireLinkedRequestAnswers,
  attachFounderQuestionnaireLinkedRequestEventIds,
  buildFounderQuestionnaireLinkedRequestArtifacts,
  buildFounderQuestionnaireLinkedRequestEvents,
} from "./questionnaire-request-artifacts";

function buildQuestionnaireSummary(args: {
  request: PortfolioFounderRequest;
  response: FounderQuestionnaireResponse;
}) {
  return args.response.submissionChannel === "discord"
    ? `Founder completed ${args.request.title} over Discord.`
    : `Founder completed ${args.request.title}.`;
}

export type DispatchFounderQuestionnaireSubmissionResult = {
  response: FounderQuestionnaireResponse;
  profile: FounderProfileDraft;
  portalState: unknown;
  updatedAt: string;
  eventId: string | null;
};

export async function dispatchFounderQuestionnaireSubmission(args: DispatchFounderQuestionnaireSubmissionArgs) {
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder questionnaire submission");
  }

  return runAcceleratorPrimitive<unknown, DispatchFounderQuestionnaireSubmissionResult>({
    primitiveId: "accelerator.ingest.questionnaire_response",
    actor: {
      actorId: args.actorId,
      actorClass: resolveQuestionnaireSubmissionActorClass(args),
      tenantId,
      portalId: args.context.portal.id,
    },
    scope: {
      tenantId,
      portalId: args.context.portal.id,
      requestedSurface: args.submissionChannel === "discord" ? "mcp" : "portal",
      sourceEventId: `${args.request.id}:${args.questionnaire.id}:${args.at ?? "now"}`,
    },
    input: {
      requestId: args.request.id,
      questionnaireId: args.questionnaire.id,
      submissionChannel: args.submissionChannel,
      answerKeys: Object.keys(args.answers).sort(),
      submittedByActorType: args.submittedByActorType ?? "founder",
    },
    store: createProductionSupabasePrimitiveRunStore(args.db),
    recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
    workflow: {
      store: createBestEffortSupabaseWorkflowRunStore(args.db),
      workflowDefinitionId: "accelerator.workflow.questionnaire_response",
      blockType: "questionnaire_response.ingest",
      parentPocketRef: `community/${tenantId}/portal/${args.context.portal.id}/questionnaires`,
    },
    invalidateCache: revalidateAcceleratorPrimitiveCacheTags,
    handler: () => dispatchFounderQuestionnaireSubmissionImpl(args),
  });
}

type DispatchFounderQuestionnaireSubmissionArgs = {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  request: PortfolioFounderRequest;
  questionnaire: FounderQuestionnaireDefinition;
  answers: Record<string, unknown>;
  actorId: string | null;
  actorType?: "user" | "system";
  submittedByActorType?: "founder" | "operator" | "system";
  submissionChannel: FounderQuestionnaireSubmissionChannel;
  at?: string | null;
  metadata?: Record<string, unknown>;
};

function resolveQuestionnaireSubmissionActorClass(args: DispatchFounderQuestionnaireSubmissionArgs): AcceleratorPrimitiveActorClass {
  if (args.actorType === "system" || args.submittedByActorType === "system") return "system";
  if (args.submittedByActorType === "operator") return "operator";
  if (args.submissionChannel === "discord") return "mcp";
  return "founder";
}

async function dispatchFounderQuestionnaireSubmissionImpl(
  args: DispatchFounderQuestionnaireSubmissionArgs,
) : Promise<DispatchFounderQuestionnaireSubmissionResult> {
  const currentDraft = buildFounderProfileDraft(args.context.snapshot.acceleratorDataPack);
  const prepared = prepareFounderQuestionnaireSubmission({
    questionnaire: args.questionnaire,
    answers: args.answers,
  });

  if (prepared.validationErrors.length > 0) {
    throw new Error(prepared.validationErrors.join(" "));
  }

  const updatedAt = args.at ?? new Date().toISOString();
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder questionnaire submission");
  }
  const existingDrafts = args.context.snapshot.acceleratorDataPack.questionnaires?.drafts ?? [];
  const existingResponses = args.context.snapshot.acceleratorDataPack.questionnaires?.responses ?? [];
  const baseResponse: FounderQuestionnaireResponse = {
    id: crypto.randomUUID(),
    campaignId: args.request.campaignId,
    requestId: args.request.id,
    questionnaireId: args.questionnaire.id,
    submissionChannel: args.submissionChannel,
    submittedAt: updatedAt,
    answers: prepared.answers,
    customFieldAnswers: prepared.customFieldAnswers,
    submittedByActorId: args.actorId,
    submittedByActorType: args.submittedByActorType ?? "founder",
    metadata: args.metadata ?? {},
  };
  const linkedRequestArtifacts = buildFounderQuestionnaireLinkedRequestArtifacts({
    blocks: prepared.requestBlockAnswers,
    response: baseResponse,
  });
  const linkedResponse = applyFounderQuestionnaireLinkedRequestAnswers({
    artifacts: linkedRequestArtifacts,
    response: baseResponse,
  });
  const blockTokenPacket = buildFounderQuestionnaireBlockTokenPacket({
    questionnaire: args.questionnaire,
    answers: linkedResponse.answers,
    status: "submitted",
    requestId: args.request.id,
    campaignId: args.request.campaignId,
    generatedAt: updatedAt,
  });
  const portalBlockStream = buildAcceleratorQuestionnairePortalBlockStream({
    packet: blockTokenPacket,
    portalId: args.context.portal.id,
    tenantId,
    source: "founder_portal_update",
  });
  const responseMetadata = mergeAcceleratorPortalBlockStreamMetadata(
    mergeFounderQuestionnaireBlockTokenMetadata(linkedResponse.metadata, blockTokenPacket),
    portalBlockStream,
  );
  const response = {
    ...linkedResponse,
    metadata: responseMetadata,
  } satisfies FounderQuestionnaireResponse;
  const nextResponses = upsertFounderQuestionnaireResponse({
    responses: existingResponses,
    response,
  });
  const nextDrafts = removeFounderQuestionnaireDraft({
    drafts: existingDrafts,
    requestId: args.request.id,
    campaignId: args.request.campaignId,
    questionnaireId: args.questionnaire.id,
  });
  const summary = buildQuestionnaireSummary({
    request: args.request,
    response,
  });
  const answerSnapshots = buildFounderQuestionnaireAnswerSnapshots({
    questionnaire: args.questionnaire,
    answers: response.answers,
  });
  const evidenceContentText = buildFounderQuestionnaireEvidenceText({
    questionnaire: args.questionnaire,
    answers: response.answers,
    requestTitle: args.request.title,
    submittedAt: updatedAt,
  });
  const mutation = await dispatchFounderProfileMutation({
    db: args.db,
    context: args.context,
    currentDraft,
    widgetId: prepared.primaryWidgetId,
    updates: prepared.mappedDraftUpdates,
    source: "founder_portal_update",
    summary,
    eventType: "founder_questionnaire_submitted",
    actorId: args.actorId ?? "system",
    actorType: args.actorType ?? "user",
    at: updatedAt,
    additionalPatch: {
      questionnaires: {
        drafts: nextDrafts,
        responses: nextResponses,
      },
    },
    additionalEvents: buildFounderQuestionnaireLinkedRequestEvents({
      artifacts: linkedRequestArtifacts,
      parentRequest: args.request,
      questionnaireId: args.questionnaire.id,
      questionnaireTitle: args.questionnaire.title,
      responseId: response.id,
      submittedAt: updatedAt,
    }).map((event) => ({
      ...event,
      actorId: args.actorId ?? "system",
      actorType: args.actorType ?? "user",
    })),
    additionalBackgroundJobs: [
      {
        jobType: "accelerator.analytics-health.refresh",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          reason: "founder_questionnaire_submitted",
          triggerEventType: "founder_questionnaire_submitted",
        },
        tenantId,
        idempotencyKey: `accelerator.analytics-health.refresh:${args.context.portal.id}:${updatedAt}:founder_questionnaire_submitted`,
      },
    ],
    buildEventPayload: ({ changedCanonicalPaths }) => ({
      responseId: response.id,
      campaignId: args.request.campaignId,
      requestId: args.request.id,
      questionnaireId: args.questionnaire.id,
      questionnaireTitle: args.questionnaire.title,
      requestTitle: args.request.title,
      submissionChannel: args.submissionChannel,
      widgetId: prepared.primaryWidgetId,
      targetWidgetId: prepared.primaryWidgetId,
      mappedDraftKeys: prepared.mappedDraftKeys,
      changedCanonicalPaths,
      answers: response.answers,
      answerSnapshots,
      customFieldAnswers: response.customFieldAnswers,
      blockTokenStream: blockTokenPacket,
      portalBlockStream,
      metadata: response.metadata ?? {},
    }),
  });
  const responseWithEventIds = attachFounderQuestionnaireLinkedRequestEventIds({
    artifacts: linkedRequestArtifacts,
    response,
    requestEventIds: mutation.eventIds.slice(1),
  });

  try {
    const snapshot = parseAcceleratorPublishedSnapshot(mutation.portalState);
    if (snapshot) {
      const link = await ensureAcceleratorRecordIdentityLink({
        db: args.db,
        tenantId,
        portalId: args.context.portal.id,
        portalSlug: null,
        portalName: mutation.startupName,
        dataPack: snapshot.acceleratorDataPack,
        lastActivityAt: updatedAt,
      });

      await recordAcceleratorRecordEvidence({
        db: args.db,
        tenantId,
        portalId: args.context.portal.id,
        founderId: link.founderId,
        ventureId: link.ventureId,
        sourceKind: "questionnaire_submission",
        externalSourceId: response.id,
        sourceLabel: args.questionnaire.title,
        summary,
        contentText: evidenceContentText,
        actorId: args.actorId ?? null,
        actorType: args.actorType === "system" ? "system" : "user",
        deterministic: true,
        processedAt: updatedAt,
        metadataJson: {
          questionnaireId: args.questionnaire.id,
          questionnaireTitle: args.questionnaire.title,
          requestId: args.request.id,
          requestTitle: args.request.title,
          campaignId: args.request.campaignId,
          submissionChannel: args.submissionChannel,
          answers: responseWithEventIds.answers,
          answerSnapshots,
          blockTokenStream: blockTokenPacket,
          portalBlockStream,
          customFieldAnswers: responseWithEventIds.customFieldAnswers,
          linkedRequestIds: linkedRequestArtifacts.map((artifact) => artifact.requestId),
          metadata: response.metadata ?? {},
        },
      });
    }
  } catch (error) {
    console.error("[dispatch-founder-questionnaire-submission] records evidence failed:", error);
  }

  return {
    response: responseWithEventIds,
    profile: mutation.nextProfile,
    portalState: mutation.portalState,
    updatedAt,
    eventId: mutation.eventId,
  };
}
