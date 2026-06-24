import { loadAcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import { getPortfolioProposalById } from "@/lib/accelerator/portfolio/contextualization";
import {
  loadPersistedPortfolioProposalProjection,
  persistPortfolioProposalProjection,
} from "@/lib/accelerator/background-jobs/proposal-projections";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorProposalPersistJob: QueueJobDefinition<"accelerator.proposal.persist"> = {
  jobName: "accelerator.proposal.persist",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId || !payload.portalId || !payload.proposalId) {
      throw new Error("Missing tenantId, portalId, or proposalId for accelerator proposal persist job");
    }

    const context = await loadAcceleratorPortalContext({
      db,
      tenantId,
      portalId: payload.portalId,
    });

    if (!context) {
      return {
        tenantId,
        portalId: payload.portalId,
        proposalId: payload.proposalId,
        skipped: true,
        reason: "Accelerator portal context was unavailable",
      };
    }

    const storedState = context.snapshot.portfolioState ?? null;
    const proposal = getPortfolioProposalById({
      storedState,
      proposalId: payload.proposalId,
    });

    if (!proposal) {
      return {
        tenantId,
        portalId: payload.portalId,
        proposalId: payload.proposalId,
        skipped: true,
        reason: "Proposal was not present in stored portfolio state",
      };
    }

    const fallbackProjection = proposal.sourceSubmissionId
      ? await loadPersistedPortfolioProposalProjection({
          db,
          tenantId,
          portalId: payload.portalId,
          proposalId: proposal.id,
        })
      : null;
    const sourceSubmission = proposal.sourceSubmissionId
      ? storedState?.contextSubmissions.find((submission) => submission.id === proposal.sourceSubmissionId)
        ?? fallbackProjection?.sourceSubmission
        ?? null
      : null;

    const projection = await persistPortfolioProposalProjection({
      db,
      tenantId,
      portalId: payload.portalId,
      proposal,
      sourceSubmission,
      reason: payload.reason ?? null,
      triggerEventType: payload.triggerEventType ?? null,
    });

    return {
      tenantId,
      portalId: payload.portalId,
      proposalId: payload.proposalId,
      status: proposal.status,
      projectedAt: projection.projectedAt,
      hasSourceSubmission: Boolean(sourceSubmission),
    };
  },
};
