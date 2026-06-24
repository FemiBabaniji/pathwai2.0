import type { AcceleratorContextLedgerEntry } from "@/lib/accelerator/packet/types";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import {
  DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT,
  buildLedgerCandidates,
  buildLedgerEntry,
  readString,
} from "./context-ledger-candidates";
import {
  buildRelevanceBySubmissionId,
  scoreLedgerCandidate,
} from "./context-ledger-scoring";

export { DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT } from "./context-ledger-candidates";

export function buildAcceleratorContextLedger(args: {
  portfolioState?: PortfolioStoredState | null;
  limit?: number;
  queryEmbedding?: readonly number[] | null;
  now?: string;
  includePrivateToPathwai?: boolean;
  relevanceBySubmissionId?: ReadonlyMap<string, number> | null;
}): AcceleratorContextLedgerEntry[] {
  const candidates = buildLedgerCandidates({
    portfolioState: args.portfolioState,
    includePrivateToPathwai: args.includePrivateToPathwai,
  });

  if (candidates.length === 0) {
    return [];
  }

  const rankedEntries = candidates
    .map((candidate) => ({
      candidate,
      score: scoreLedgerCandidate({
        candidate,
        now: args.now,
        includePrivateToPathwai: args.includePrivateToPathwai,
        queryEmbedding: args.queryEmbedding,
        relevanceBySubmissionId: args.relevanceBySubmissionId,
      }),
    }))
    .filter((entry) => entry.score.final > 0)
    .sort((left, right) => (
      right.score.final - left.score.final
      || right.score.relevance - left.score.relevance
      || right.score.visibility - left.score.visibility
      || right.score.recency - left.score.recency
      || right.candidate.submission.createdAt.localeCompare(left.candidate.submission.createdAt)
      || left.candidate.submission.id.localeCompare(right.candidate.submission.id)
    ));
  const rawEntries = rankedEntries
    .filter(({ candidate }) => candidate.submission.kind !== "summary")
    .slice(0, args.limit ?? DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT);
  const rawEntryIds = new Set(rawEntries.map(({ candidate }) => candidate.submission.id));
  const summaryEntries = rankedEntries.filter(({ candidate }) => (
    candidate.submission.kind === "summary" && !rawEntryIds.has(candidate.submission.id)
  ));

  return [
    ...rawEntries,
    ...summaryEntries,
  ].map(({ candidate }) => buildLedgerEntry({
    submission: candidate.submission,
    proposal: candidate.proposal,
  }));
}

export async function buildAcceleratorContextLedgerForQuery(args: {
  portfolioState?: PortfolioStoredState | null;
  queryText?: string | null;
  queryEmbedding?: readonly number[] | null;
  limit?: number;
  now?: string;
  includePrivateToPathwai?: boolean;
}): Promise<AcceleratorContextLedgerEntry[]> {
  const queryText = readString(args.queryText);
  const candidates = buildLedgerCandidates({
    portfolioState: args.portfolioState,
    includePrivateToPathwai: args.includePrivateToPathwai,
  });

  if (!queryText || candidates.length === 0) {
    return buildAcceleratorContextLedger(args);
  }

  try {
    const { queryEmbedding, relevanceBySubmissionId } = await buildRelevanceBySubmissionId({
      candidates,
      queryText,
      queryEmbedding: args.queryEmbedding,
    });

    return buildAcceleratorContextLedger({
      ...args,
      queryEmbedding,
      relevanceBySubmissionId,
    });
  } catch {
    return buildAcceleratorContextLedger(args);
  }
}
