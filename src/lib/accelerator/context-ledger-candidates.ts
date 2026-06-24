import { summarizeFounderWidgetLabel } from "@/lib/accelerator/founder-profile-draft";
import type { AcceleratorContextLedgerEntry } from "@/lib/accelerator/packet/types";
import {
  readAcceleratorPortalBlockStreamKnowledgeLines,
  readAcceleratorPortalBlockStreamPacketFromMetadata,
} from "@/lib/accelerator/portal-block-stream";
import {
  readPortfolioContextVisibilityScope,
  type PortfolioContextSubmission,
  type PortfolioContextVisibilityScope,
  type PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";

export const DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT = 8;

export type LedgerCandidate = {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal | null;
  visibilityScope: PortfolioContextVisibilityScope;
  candidateText: string | null;
};

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.map((entry) => readString(entry)).filter((entry): entry is string => Boolean(entry))
    : [];
}

function buildChangeFieldLabel(canonicalPath: string) {
  const segment = canonicalPath.split(".").filter(Boolean).pop() ?? canonicalPath;
  const spaced = segment
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .trim();

  return spaced.length > 0
    ? `${spaced.slice(0, 1).toUpperCase()}${spaced.slice(1)}`
    : canonicalPath;
}

function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

function compareCreatedAtDescending(
  left: Pick<PortfolioContextSubmission, "createdAt">,
  right: Pick<PortfolioContextSubmission, "createdAt">,
) {
  return right.createdAt.localeCompare(left.createdAt);
}

function isContextLedgerSubmission(submission: PortfolioContextSubmission) {
  return submission.actorType === "founder"
    || (submission.actorType === "system" && submission.kind === "summary");
}

function resolveVisibilityScope(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal | null;
}) {
  return readPortfolioContextVisibilityScope(
    args.submission.metadata?.visibilityScope ?? args.proposal?.metadata?.visibilityScope,
    args.submission.kind === "context" ? "ai_only" : "publishable_to_portal",
  );
}

function readLedgerCandidateText(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal | null;
}) {
  return readString([
    readString(args.submission.text),
    readString(args.proposal?.summary),
  ].filter(Boolean).join("\n\n"));
}

function readLedgerBlockStream(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal | null;
}) {
  const packet = readAcceleratorPortalBlockStreamPacketFromMetadata(args.submission.metadata)
    ?? readAcceleratorPortalBlockStreamPacketFromMetadata(args.proposal?.metadata);
  if (!packet) return null;

  const lines = readAcceleratorPortalBlockStreamKnowledgeLines(args.submission.metadata, 6)
    .concat(readAcceleratorPortalBlockStreamKnowledgeLines(args.proposal?.metadata, 6))
    .filter((line, index, collection) => collection.indexOf(line) === index)
    .slice(0, 6);

  return {
    version: packet.version,
    streamKind: packet.streamKind,
    headHash: packet.headHash,
    tokenCount: packet.tokens.length,
    lines,
  };
}

export function buildLedgerEntry(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal | null;
}): AcceleratorContextLedgerEntry {
  const widgetId = args.submission.widgetId ?? args.proposal?.widgetIds[0] ?? null;

  return {
    submissionId: args.submission.id,
    proposalId: args.proposal?.id ?? null,
    createdAt: args.submission.createdAt,
    kind: args.submission.kind,
    visibilityScope: resolveVisibilityScope(args),
    proposalStatus: args.proposal?.status ?? null,
    widgetLabel: widgetId ? summarizeFounderWidgetLabel(widgetId) : null,
    note: readString(args.submission.text),
    fileRef: readString(args.submission.fileRef),
    proposalSummary: readString(args.proposal?.summary),
    proposedFields: unique(
      (args.proposal?.changes ?? [])
        .map((change) => buildChangeFieldLabel(change.canonicalPath))
        .filter((label) => label.length > 0),
    ),
    blockStream: readLedgerBlockStream(args),
  };
}

function buildProposalBySubmissionId(portfolioState?: PortfolioStoredState | null) {
  return new Map(
    (portfolioState?.proposals ?? [])
      .filter((proposal) => typeof proposal.sourceSubmissionId === "string" && proposal.sourceSubmissionId.length > 0)
      .map((proposal) => [proposal.sourceSubmissionId as string, proposal] as const),
  );
}

export function buildLedgerCandidates(args: {
  portfolioState?: PortfolioStoredState | null;
  includePrivateToPathwai?: boolean;
}): LedgerCandidate[] {
  const proposalBySubmissionId = buildProposalBySubmissionId(args.portfolioState);
  const summarizedSubmissionIds = new Set(
    (args.portfolioState?.contextSubmissions ?? [])
      .filter((submission) => submission.actorType === "system" && submission.kind === "summary")
      .flatMap((submission) => readStringArray(submission.metadata?.summarySourceSubmissionIds)),
  );

  return (args.portfolioState?.contextSubmissions ?? [])
    .filter((submission) => isContextLedgerSubmission(submission))
    .filter((submission) => (
      submission.kind === "summary" || !summarizedSubmissionIds.has(submission.id)
    ))
    .sort(compareCreatedAtDescending)
    .map((submission) => {
      const proposal = proposalBySubmissionId.get(submission.id) ?? null;
      return {
        submission,
        proposal,
        visibilityScope: resolveVisibilityScope({
          submission,
          proposal,
        }),
        candidateText: readLedgerCandidateText({
          submission,
          proposal,
        }),
      } satisfies LedgerCandidate;
    })
    .filter((candidate) => (
      args.includePrivateToPathwai === true
        ? true
        : candidate.visibilityScope !== "private_to_pathwai"
    ));
}
