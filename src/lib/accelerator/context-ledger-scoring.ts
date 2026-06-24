import { generateTextEmbedding, resolveOpenAiEmbeddingModel } from "@/lib/ai/embeddings";
import type { PortfolioContextVisibilityScope } from "@/lib/accelerator/portfolio/schema";
import type { LedgerCandidate } from "./context-ledger-candidates";

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const CONTEXT_LEDGER_RECENCY_HALF_LIFE_DAYS = 30;
const DEFAULT_CONTEXT_LEDGER_QUERYLESS_RELEVANCE = 1;
const DEFAULT_CONTEXT_LEDGER_NEUTRAL_RELEVANCE = 0.5;
const DEFAULT_CONTEXT_LEDGER_PRIVATE_VISIBILITY_WEIGHT = 0.2;
const DEFAULT_CONTEXT_LEDGER_AI_ONLY_VISIBILITY_WEIGHT = 0.7;
const DEFAULT_CONTEXT_LEDGER_PUBLISHABLE_VISIBILITY_WEIGHT = 1;

function readDateValue(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildVisibilityScore(scope: PortfolioContextVisibilityScope, includePrivateToPathwai = false) {
  switch (scope) {
    case "publishable_to_portal":
      return DEFAULT_CONTEXT_LEDGER_PUBLISHABLE_VISIBILITY_WEIGHT;
    case "ai_only":
      return DEFAULT_CONTEXT_LEDGER_AI_ONLY_VISIBILITY_WEIGHT;
    case "private_to_pathwai":
      return includePrivateToPathwai ? DEFAULT_CONTEXT_LEDGER_PRIVATE_VISIBILITY_WEIGHT : 0;
    default:
      return 0;
  }
}

function buildRecencyScore(createdAt: string, now: string | null | undefined) {
  const createdAtValue = readDateValue(createdAt);
  const nowValue = readDateValue(now) ?? Date.now();
  if (createdAtValue === null) {
    return 0;
  }

  const ageDays = Math.max(0, nowValue - createdAtValue) / DAY_IN_MS;
  return 1 / (1 + (ageDays / CONTEXT_LEDGER_RECENCY_HALF_LIFE_DAYS));
}

function cosineSimilarity(left: readonly number[], right: readonly number[]) {
  if (left.length === 0 || right.length === 0 || left.length !== right.length) {
    return null;
  }

  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftValue = left[index] ?? 0;
    const rightValue = right[index] ?? 0;
    dotProduct += leftValue * rightValue;
    leftMagnitude += leftValue * leftValue;
    rightMagnitude += rightValue * rightValue;
  }

  if (leftMagnitude === 0 || rightMagnitude === 0) {
    return null;
  }

  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

function normalizeCosineSimilarity(value: number | null) {
  if (value === null) {
    return DEFAULT_CONTEXT_LEDGER_NEUTRAL_RELEVANCE;
  }

  return Math.max(0, Math.min(1, (value + 1) / 2));
}

export function scoreLedgerCandidate(args: {
  candidate: LedgerCandidate;
  now?: string;
  includePrivateToPathwai?: boolean;
  queryEmbedding?: readonly number[] | null;
  relevanceBySubmissionId?: ReadonlyMap<string, number> | null;
}) {
  const recency = buildRecencyScore(args.candidate.submission.createdAt, args.now);
  const visibility = buildVisibilityScore(args.candidate.visibilityScope, args.includePrivateToPathwai);
  const relevance = args.queryEmbedding && args.relevanceBySubmissionId
    ? args.relevanceBySubmissionId.get(args.candidate.submission.id) ?? DEFAULT_CONTEXT_LEDGER_NEUTRAL_RELEVANCE
    : DEFAULT_CONTEXT_LEDGER_QUERYLESS_RELEVANCE;

  return {
    recency,
    visibility,
    relevance,
    final: recency * visibility * relevance,
  };
}

function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

export async function buildRelevanceBySubmissionId(args: {
  candidates: readonly LedgerCandidate[];
  queryText: string;
  queryEmbedding?: readonly number[] | null;
}) {
  const model = resolveOpenAiEmbeddingModel();
  const queryEmbedding = args.queryEmbedding && args.queryEmbedding.length > 0
    ? [...args.queryEmbedding]
    : await generateTextEmbedding({
        input: args.queryText,
        model,
      });
  const candidateTextValues = unique(
    args.candidates
      .map((candidate) => candidate.candidateText)
      .filter((value): value is string => Boolean(value)),
  );

  if (candidateTextValues.length === 0) {
    return {
      queryEmbedding,
      relevanceBySubmissionId: null,
    };
  }

  const embeddings = await Promise.all(
    candidateTextValues.map(async (candidateText) => ([
      candidateText,
      await generateTextEmbedding({
        input: candidateText,
        model,
      }),
    ] as const)),
  );
  const embeddingByText = new Map(embeddings);
  const relevanceBySubmissionId = new Map<string, number>();

  for (const candidate of args.candidates) {
    const candidateEmbedding = candidate.candidateText
      ? embeddingByText.get(candidate.candidateText) ?? null
      : null;
    const similarity = candidateEmbedding
      ? cosineSimilarity(queryEmbedding, candidateEmbedding)
      : null;
    relevanceBySubmissionId.set(
      candidate.submission.id,
      normalizeCosineSimilarity(similarity),
    );
  }

  return {
    queryEmbedding,
    relevanceBySubmissionId,
  };
}
