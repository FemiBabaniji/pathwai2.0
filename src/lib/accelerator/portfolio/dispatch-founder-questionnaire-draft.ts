import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildFounderQuestionnaireBlockTokenPacket,
  mergeFounderQuestionnaireBlockTokenMetadata,
  prepareFounderQuestionnaireDraft,
  removeFounderQuestionnaireDraft,
  upsertFounderQuestionnaireDraft,
} from "@/lib/accelerator/questionnaires";
import type {
  FounderQuestionnaireDefinition,
  FounderQuestionnaireDraft,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio/schema";
import {
  buildAcceleratorQuestionnairePortalBlockStream,
  mergeAcceleratorPortalBlockStreamMetadata,
} from "@/lib/accelerator/portal-block-stream";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  type AcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";

export type DispatchFounderQuestionnaireDraftResult = {
  draft: FounderQuestionnaireDraft | null;
  portalState: unknown;
  updatedAt: string;
};

export async function dispatchFounderQuestionnaireDraft(args: {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  request: PortfolioFounderRequest;
  questionnaire: FounderQuestionnaireDefinition;
  answers: Record<string, unknown>;
  at?: string | null;
  metadata?: Record<string, unknown>;
}) : Promise<DispatchFounderQuestionnaireDraftResult> {
  const updatedAt = args.at ?? new Date().toISOString();
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder questionnaire draft");
  }

  const prepared = prepareFounderQuestionnaireDraft({
    questionnaire: args.questionnaire,
    answers: args.answers,
  });
  const existingDrafts = args.context.snapshot.acceleratorDataPack.questionnaires?.drafts ?? [];
  const blockTokenPacket = buildFounderQuestionnaireBlockTokenPacket({
    questionnaire: args.questionnaire,
    answers: prepared.answers,
    status: "draft",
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
  const draftMetadata = mergeAcceleratorPortalBlockStreamMetadata(
    mergeFounderQuestionnaireBlockTokenMetadata(args.metadata, blockTokenPacket),
    portalBlockStream,
  );
  const draft = Object.keys(prepared.answers).length > 0
    ? {
        requestId: args.request.id,
        campaignId: args.request.campaignId,
        questionnaireId: args.questionnaire.id,
        updatedAt,
        answers: prepared.answers,
        metadata: draftMetadata,
      } satisfies FounderQuestionnaireDraft
    : null;
  const nextDrafts = draft
    ? upsertFounderQuestionnaireDraft({
        drafts: existingDrafts,
        draft,
      })
    : removeFounderQuestionnaireDraft({
        drafts: existingDrafts,
        requestId: args.request.id,
        campaignId: args.request.campaignId,
        questionnaireId: args.questionnaire.id,
      });
  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    patch: {
      questionnaires: {
        drafts: nextDrafts,
      },
    },
    updateSource: "founder_portal_update",
  });
  const { portalState, portalStateGated } = portalStateBundle;

  await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: args.context.portal.id,
    tenantId,
    portalName: args.context.portal.name,
    portalState,
    portalStateGated,
    events: draft ? [{
      eventType: "founder_questionnaire_draft_saved",
      payload: {
        requestId: args.request.id,
        campaignId: args.request.campaignId,
        questionnaireId: args.questionnaire.id,
        requestTitle: args.request.title ?? args.questionnaire.title,
        questionnaireTitle: args.questionnaire.title,
        updatedAt,
        answerCount: Object.keys(prepared.answers).length,
        summary: `Founder saved progress on ${args.request.title ?? args.questionnaire.title}.`,
        blockTokenStream: blockTokenPacket,
        portalBlockStream,
        metadata: draft.metadata ?? {},
      },
      actorId: null,
      actorType: "user",
    }] : [],
  });

  return {
    draft,
    portalState,
    updatedAt,
  };
}
