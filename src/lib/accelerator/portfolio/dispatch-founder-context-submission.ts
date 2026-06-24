import type { SupabaseClient } from "@supabase/supabase-js";
import { buildProposalTrustPolicyAuditContext } from "@/lib/accelerator/trust-policy";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  type AcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import {
  createAcceleratorRecordEvidenceFromSubmission,
  upsertAcceleratorRecordProposalFromPortfolioProposal,
} from "@/lib/accelerator/records/service";
import {
  buildAcceleratorContextSubmissionBlockStream,
  mergeAcceleratorPortalBlockStreamMetadata,
} from "@/lib/accelerator/portal-block-stream";
import {
  createProductionSupabasePrimitiveRunStore,
  createBestEffortSupabaseWorkflowRunStore,
  resolveProductionAcceleratorPrimitiveRecordingMode,
  runAcceleratorPrimitive,
} from "@/lib/accelerator/primitives";
import { revalidateAcceleratorPrimitiveCacheTags } from "@/lib/server/next-data-cache";
import { readPortfolioSourceTrustTier } from "./source-policy";
import type {
  PortfolioContextSubmission,
  PortfolioEnrichmentProposal,
} from "./schema";
import { applyPortfolioContextualizationState } from "./contextualization";
import { applyAtomicAcceleratorPortalMutation } from "./apply-atomic-accelerator-portal-mutation";

export type DispatchFounderContextSubmissionResult = {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
  portalState: unknown;
  updatedAt: string;
  submissionEventId: string | null;
  proposalEventId: string | null;
};

export async function dispatchFounderContextSubmission(args: DispatchFounderContextSubmissionArgs) {
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder context submission");
  }

  return runAcceleratorPrimitive<unknown, DispatchFounderContextSubmissionResult>({
    primitiveId: "accelerator.ingest.context_submission",
    actor: {
      actorId: args.actorId,
      actorClass: "founder",
      tenantId,
      portalId: args.context.portal.id,
    },
    scope: {
      tenantId,
      portalId: args.context.portal.id,
      requestedSurface: "portal",
      sourceEventId: args.submission.id,
    },
    input: {
      submissionId: args.submission.id,
      proposalId: args.proposal.id,
      widgetId: args.submission.widgetId ?? null,
      kind: args.submission.kind,
      createdAt: args.submission.createdAt,
    },
    store: createProductionSupabasePrimitiveRunStore(args.db),
    recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
    workflow: {
      store: createBestEffortSupabaseWorkflowRunStore(args.db),
      workflowDefinitionId: "accelerator.workflow.context_submission",
      blockType: "context_submission.ingest",
      parentPocketRef: `community/${tenantId}/portal/${args.context.portal.id}/context-ledger`,
    },
    invalidateCache: revalidateAcceleratorPrimitiveCacheTags,
    handler: () => dispatchFounderContextSubmissionImpl(args),
  });
}

type DispatchFounderContextSubmissionArgs = {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
  actorId: string;
};

async function dispatchFounderContextSubmissionImpl(
  args: DispatchFounderContextSubmissionArgs,
) : Promise<DispatchFounderContextSubmissionResult> {
  const updatedAt = args.submission.createdAt;
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder context submission");
  }
  const portalBlockStream = buildAcceleratorContextSubmissionBlockStream({
    submission: args.submission,
    proposal: args.proposal,
    portalId: args.context.portal.id,
    tenantId,
  });
  const submission = {
    ...args.submission,
    metadata: mergeAcceleratorPortalBlockStreamMetadata(args.submission.metadata, portalBlockStream),
  } satisfies PortfolioContextSubmission;
  const proposal = {
    ...args.proposal,
    metadata: mergeAcceleratorPortalBlockStreamMetadata(args.proposal.metadata, portalBlockStream),
  } satisfies PortfolioEnrichmentProposal;
  const isStoredGatedProposal = readPortfolioSourceTrustTier(
    proposal.metadata?.sourceTrustTier,
    null,
  ) === "stored_gated";
  const trustPolicy = buildProposalTrustPolicyAuditContext({
    proposal,
    actorClass: "founder",
  });
  const nextPortfolioState = applyPortfolioContextualizationState({
    storedState: args.context.snapshot.portfolioState ?? null,
    submission,
    proposal,
  });
  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    portalName: args.context.portal.name,
    updateSource: "founder_portal_update",
    portfolioState: nextPortfolioState,
  });
  const { portalState, portalStateGated } = portalStateBundle;
  const mutationResult = await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: args.context.portal.id,
    tenantId,
    portalState,
    portalStateGated,
    events: [
      {
        eventType: "founder_context_submitted",
        payload: {
          submissionId: submission.id,
          widgetId: submission.widgetId ?? null,
          kind: submission.kind,
          text: submission.text ?? null,
          fileRef: submission.fileRef ?? null,
          portalBlockStream,
          metadata: submission.metadata ?? {},
          trustPolicy,
        },
        actorId: args.actorId,
        actorType: "user",
      },
      {
        eventType: "founder_ai_enrichment_proposed",
        payload: {
          proposalId: proposal.id,
          sourceSubmissionId: proposal.sourceSubmissionId,
          widgetIds: proposal.widgetIds,
          summary: proposal.summary,
          inputKind: proposal.inputKind,
          activitySummary: proposal.activitySummary ?? null,
          changes: proposal.changes,
          provider: proposal.provider ?? null,
          model: proposal.model ?? null,
          portalBlockStream,
          metadata: proposal.metadata ?? {},
          trustPolicy,
        },
        actorId: args.actorId,
        actorType: "user",
      },
    ],
    backgroundJobs: [
      {
        jobType: "accelerator.proposal.persist",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          proposalId: proposal.id,
          reason: "founder_ai_enrichment_proposed",
          triggerEventType: "founder_ai_enrichment_proposed",
        },
        tenantId,
        idempotencyKey: `accelerator.proposal.persist:${args.context.portal.id}:${proposal.id}:${updatedAt}`,
      },
      {
        jobType: "accelerator.analytics-health.refresh",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          reason: "founder_ai_enrichment_proposed",
          triggerEventType: "founder_ai_enrichment_proposed",
        },
        tenantId,
        idempotencyKey: `accelerator.analytics-health.refresh:${args.context.portal.id}:${updatedAt}`,
      },
      ...(!isStoredGatedProposal
        ? [{
            jobType: "accelerator.records.evidence.process" as const,
            payload: {
              tenantId,
              portalId: args.context.portal.id,
              reason: "founder_context_submitted",
            },
            tenantId,
            idempotencyKey: `accelerator.records.evidence.process:${args.context.portal.id}:${submission.id}`,
          }]
        : []),
    ],
  });
  const submissionEventId = mutationResult.eventIds[0] ?? null;
  const proposalEventId = mutationResult.eventIds[1] ?? null;

  if (!isStoredGatedProposal) {
    try {
      const evidence = await createAcceleratorRecordEvidenceFromSubmission({
        db: args.db,
        tenantId,
        portalId: args.context.portal.id,
        portalSlug: null,
        portalName: args.context.portal.name,
        dataPack: args.context.snapshot.acceleratorDataPack,
        submission,
        actorId: args.actorId,
      });

      await upsertAcceleratorRecordProposalFromPortfolioProposal({
        db: args.db,
        tenantId,
        portalId: args.context.portal.id,
        portalSlug: null,
        portalName: args.context.portal.name,
        dataPack: args.context.snapshot.acceleratorDataPack,
        proposal,
        actorUserId: args.actorId,
        evidenceId: evidence.id,
      });
    } catch (error) {
      console.error("[dispatch-founder-context-submission] records sync failed:", error);
    }
  }

  return {
    submission,
    proposal,
    portalState,
    updatedAt,
    submissionEventId,
    proposalEventId,
  };
}
