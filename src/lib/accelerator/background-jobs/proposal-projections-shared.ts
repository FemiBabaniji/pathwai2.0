import type {
  PortfolioContextSubmission,
  PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import { normalizePortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";

export type ProposalProjectionRow = {
  proposal_id: string;
  tenant_id: string;
  portal_id: string;
  source_submission_id?: string | null;
  status?: string | null;
  widget_ids?: unknown;
  summary?: string | null;
  input_kind?: string | null;
  proposal_json?: unknown;
  source_submission_json?: unknown;
  proposal_created_at?: string | null;
  proposal_confirmed_at?: string | null;
  projected_at?: string | null;
  last_reason?: string | null;
  last_trigger_event_type?: string | null;
};

export type PersistedPortfolioProposalProjection = {
  proposalId: string;
  tenantId: string;
  portalId: string;
  sourceSubmissionId: string | null;
  proposal: PortfolioEnrichmentProposal;
  sourceSubmission: PortfolioContextSubmission | null;
  projectedAt: string | null;
  lastReason: string | null;
  lastTriggerEventType: string | null;
};

export type MergedPortfolioProposalLifecycle = {
  proposals: readonly PortfolioEnrichmentProposal[];
  contextSubmissions: readonly PortfolioContextSubmission[];
  sourceSubmissionByProposalId: ReadonlyMap<string, PortfolioContextSubmission | null>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function compareProposalRecords(
  left: PortfolioEnrichmentProposal,
  right: PortfolioEnrichmentProposal,
) {
  const leftTime = Date.parse(left.createdAt);
  const rightTime = Date.parse(right.createdAt);
  return rightTime - leftTime || left.id.localeCompare(right.id);
}

function compareContextSubmissions(
  left: PortfolioContextSubmission,
  right: PortfolioContextSubmission,
) {
  const leftTime = Date.parse(left.createdAt);
  const rightTime = Date.parse(right.createdAt);
  return rightTime - leftTime || left.id.localeCompare(right.id);
}

export function normalizeProjectionRow(row: ProposalProjectionRow | null) {
  if (!row) return null;

  const normalizedState = normalizePortfolioStoredState({
    proposals: row.proposal_json ? [row.proposal_json] : [],
    contextSubmissions: row.source_submission_json ? [row.source_submission_json] : [],
  });
  const proposal = normalizedState?.proposals[0] ?? null;
  if (!proposal) {
    return null;
  }

  return {
    proposalId: row.proposal_id,
    tenantId: row.tenant_id,
    portalId: row.portal_id,
    sourceSubmissionId: readString(row.source_submission_id),
    proposal,
    sourceSubmission: normalizedState?.contextSubmissions[0] ?? null,
    projectedAt: readString(row.projected_at),
    lastReason: readString(row.last_reason),
    lastTriggerEventType: readString(row.last_trigger_event_type),
  } satisfies PersistedPortfolioProposalProjection;
}

export function sortProjectionRows(
  projections: readonly PersistedPortfolioProposalProjection[],
) {
  return [...projections].sort((left, right) => (
    compareProposalRecords(left.proposal, right.proposal)
  ));
}

export function mergePortfolioProposalLifecycle(args: {
  storedState?: PortfolioStoredState | null;
  persistedProjections?: readonly PersistedPortfolioProposalProjection[] | null;
}) : MergedPortfolioProposalLifecycle {
  const storedState = args.storedState ?? null;
  const persistedProjections = args.persistedProjections ?? [];
  const proposalById = new Map<string, PortfolioEnrichmentProposal>();
  const contextSubmissionById = new Map<string, PortfolioContextSubmission>();

  for (const projection of persistedProjections) {
    proposalById.set(projection.proposal.id, projection.proposal);
    if (projection.sourceSubmission) {
      contextSubmissionById.set(projection.sourceSubmission.id, projection.sourceSubmission);
    }
  }

  for (const submission of storedState?.contextSubmissions ?? []) {
    contextSubmissionById.set(submission.id, submission);
  }

  for (const proposal of storedState?.proposals ?? []) {
    proposalById.set(proposal.id, proposal);
  }

  const proposals = [...proposalById.values()].sort(compareProposalRecords);
  const contextSubmissions = [...contextSubmissionById.values()].sort(compareContextSubmissions);
  const sourceSubmissionByProposalId = new Map<string, PortfolioContextSubmission | null>();

  for (const proposal of proposals) {
    sourceSubmissionByProposalId.set(
      proposal.id,
      proposal.sourceSubmissionId
        ? contextSubmissionById.get(proposal.sourceSubmissionId) ?? null
        : null,
    );
  }

  return {
    proposals,
    contextSubmissions,
    sourceSubmissionByProposalId,
  };
}
