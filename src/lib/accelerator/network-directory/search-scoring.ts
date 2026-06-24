import { buildAcceleratorNetworkDirectoryDiscoverableProjection } from "./discovery-safe-fields";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "./types";
import {
  buildSemanticTokenSet,
  expandQueryTokens,
  normalizeText,
  uniqueStrings,
} from "./search-tokenization";

type ScoredQueryMatch = {
  lexicalScore: number;
  semanticScore: number;
  reasons: string[];
  matchedSignals: string[];
  inferenceMode: AcceleratorNetworkDirectoryMatch["inferenceMode"];
  confidence: number;
};

function readDateValue(value: string | null) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function buildRelationshipSummary(reasons: string[]) {
  if (reasons.length === 0) return null;
  if (reasons.length === 1) return reasons[0];
  return `${reasons[0]} ${reasons[1]}`;
}

function buildSearchConfidence(args: {
  lexicalScore: number;
  semanticScore: number;
  reasonCount: number;
  signalCount: number;
}) {
  const confidence = Math.min(0.98, Math.max(
    0.12,
    0.24
      + Math.min(args.lexicalScore / 40, 0.36)
      + Math.min(args.semanticScore / 28, 0.22)
      + Math.min(args.reasonCount, 4) * 0.04
      + Math.min(args.signalCount, 6) * 0.02,
  ));
  return Math.round(confidence * 100) / 100;
}

export function scoreQueryAgainstProfile(
  query: string,
  profile: AcceleratorNetworkDirectoryProfile,
): ScoredQueryMatch {
  const normalizedQuery = normalizeText(query);
  const queryTokens = expandQueryTokens(query);
  const querySemanticTokens = buildSemanticTokenSet(query);

  if (!normalizedQuery) {
    return {
      lexicalScore: 0,
      semanticScore: 0,
      reasons: [],
      matchedSignals: [],
      inferenceMode: "rules",
      confidence: 0.12,
    };
  }

  const projection = buildAcceleratorNetworkDirectoryDiscoverableProjection(profile);
  let lexicalScore = 0;
  let semanticScore = 0;
  const reasons: string[] = [];
  const matchedSignals: string[] = [];

  if (normalizedQuery.length >= 3 && projection.primaryTexts.some((value) => normalizeText(value).includes(normalizedQuery))) {
    lexicalScore += 18;
    reasons.push(`Direct profile match for "${query.trim()}".`);
    matchedSignals.push(query.trim());
  }

  for (const field of projection.fields) {
    const lexicalMatches = field.values.filter((value) => {
      const normalizedValue = normalizeText(value);
      if (!normalizedValue) return false;
      if (normalizedValue.includes(normalizedQuery)) return true;
      return queryTokens.some((token) => normalizedValue.includes(token));
    });

    if (lexicalMatches.length > 0) {
      lexicalScore += field.lexicalWeight + Math.min(lexicalMatches.length - 1, 2);
      reasons.push(`${field.reasonPrefix}: ${lexicalMatches[0]}.`);
      matchedSignals.push(...lexicalMatches);
    }

    const fieldSemanticTokens = buildSemanticTokenSet(field.values);
    const overlap = [...querySemanticTokens].filter((token) => fieldSemanticTokens.has(token));
    if (overlap.length > 0) {
      semanticScore += Math.ceil(field.semanticWeight * Math.min(overlap.length, 2) / 2);
      if (lexicalMatches.length === 0) {
        const semanticReason = overlap
          .slice(0, 2)
          .map((token) => token.replace(/\b\w/g, (letter) => letter.toUpperCase()))
          .join(" / ");
        reasons.push(`${field.reasonPrefix}: concept fit on ${semanticReason}.`);
      }
      matchedSignals.push(...overlap.map((token) => `concept:${token}`));
    }
  }

  const dedupedReasons = uniqueStrings(reasons).slice(0, 4);
  const dedupedSignals = uniqueStrings(matchedSignals).slice(0, 8);
  return {
    lexicalScore,
    semanticScore,
    reasons: dedupedReasons,
    matchedSignals: dedupedSignals,
    inferenceMode: semanticScore > 0 ? "hybrid" : "rules",
    confidence: buildSearchConfidence({
      lexicalScore,
      semanticScore,
      reasonCount: dedupedReasons.length,
      signalCount: dedupedSignals.length,
    }),
  };
}

export function compareMatches(
  left: AcceleratorNetworkDirectoryMatch,
  right: AcceleratorNetworkDirectoryMatch,
) {
  if (right.score !== left.score) return right.score - left.score;

  const updatedDelta =
    readDateValue(right.profile.updatedAt) - readDateValue(left.profile.updatedAt);
  if (updatedDelta !== 0) return updatedDelta;

  return left.profile.founderName.localeCompare(right.profile.founderName)
    || left.profile.startupName.localeCompare(right.profile.startupName)
    || left.profile.id.localeCompare(right.profile.id);
}
