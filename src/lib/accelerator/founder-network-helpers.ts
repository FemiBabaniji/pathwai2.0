import {
  buildAcceleratorFounderStartupIdentityFingerprint,
  dedupeAcceleratorDiscoveryIdentityCandidates,
} from "@/lib/accelerator/discovery-identity";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import { isTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/capability-helpers";
import type {
  TenantFounderMatchEdge,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import type {
  PortfolioMatchFeedback,
  PortfolioMatchOutcome,
} from "@/lib/accelerator/portfolio/schema";

export type FounderNetworkMatchFeedbackState = {
  acceptedAt: string | null;
  repliedAt: string | null;
  metAt: string | null;
  usefulAt: string | null;
  notUsefulAt: string | null;
  latestOutcome: PortfolioMatchOutcome | null;
};

export type FounderNetworkMatch = {
  id: string;
  slug: string;
  founderName: string;
  startupName: string;
  summary: string | null;
  href: string;
  score: number;
  reasons: string[];
  feedback: FounderNetworkMatchFeedbackState;
};

const EMPTY_MATCH_FEEDBACK_STATE: FounderNetworkMatchFeedbackState = {
  acceptedAt: null,
  repliedAt: null,
  metAt: null,
  usefulAt: null,
  notUsefulAt: null,
  latestOutcome: null,
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function compareNullableIso(left: string | null, right: string | null) {
  const leftTime = left ? Date.parse(left) : Number.NEGATIVE_INFINITY;
  const rightTime = right ? Date.parse(right) : Number.NEGATIVE_INFINITY;
  return leftTime - rightTime;
}

function resolveLatestMatchOutcome(feedback: PortfolioMatchFeedback | null): PortfolioMatchOutcome | null {
  if (!feedback) return null;

  const candidates = [
    { outcome: "accepted" as const, at: feedback.acceptedAt },
    { outcome: "replied" as const, at: feedback.repliedAt },
    { outcome: "met" as const, at: feedback.metAt },
    { outcome: "useful" as const, at: feedback.usefulAt },
    { outcome: "not_useful" as const, at: feedback.notUsefulAt },
  ].filter((entry) => entry.at);

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((left, right) => compareNullableIso(right.at ?? null, left.at ?? null));
  return candidates[0]?.outcome ?? null;
}

function normalizeMatchFeedbackState(feedback: PortfolioMatchFeedback | null): FounderNetworkMatchFeedbackState {
  if (!feedback) {
    return EMPTY_MATCH_FEEDBACK_STATE;
  }

  return {
    acceptedAt: feedback.acceptedAt,
    repliedAt: feedback.repliedAt,
    metAt: feedback.metAt,
    usefulAt: feedback.usefulAt,
    notUsefulAt: feedback.notUsefulAt,
    latestOutcome: resolveLatestMatchOutcome(feedback),
  };
}

function buildMatchFeedbackMap(args: {
  sourcePortalId: string;
  feedback?: readonly PortfolioMatchFeedback[] | null;
}) {
  return new Map(
    (args.feedback ?? [])
      .filter((item) => item.sourcePortalId === args.sourcePortalId)
      .map((item) => [item.targetPortalId, item] as const),
  );
}

function scoreDeltaForFeedback(feedback: FounderNetworkMatchFeedbackState) {
  if (feedback.notUsefulAt) return -10;
  if (feedback.usefulAt) return -4;
  if (feedback.metAt) return -3;
  if (feedback.repliedAt) return -2;
  if (feedback.acceptedAt) return -1;
  return 0;
}

function rankFounderNetworkMatches(matches: readonly FounderNetworkMatch[]) {
  return [...matches].sort((left, right) => (
    right.score - left.score
    || left.founderName.localeCompare(right.founderName)
    || left.startupName.localeCompare(right.startupName)
    || left.id.localeCompare(right.id)
  ));
}

function dedupeFounderNetworkMatches(matches: readonly FounderNetworkMatch[]) {
  return dedupeAcceleratorDiscoveryIdentityCandidates(matches, (match) => ({
    portalId: match.id,
    founderName: match.founderName,
    startupName: match.startupName,
  }));
}

export function finalizeFounderNetworkMatches(args: {
  sourcePortalId: string;
  matches: readonly Omit<FounderNetworkMatch, "feedback">[];
  feedback?: readonly PortfolioMatchFeedback[] | null;
  limit: number;
}) {
  const feedbackByTargetPortalId = buildMatchFeedbackMap({
    sourcePortalId: args.sourcePortalId,
    feedback: args.feedback,
  });

  return rankFounderNetworkMatches(dedupeFounderNetworkMatches(args.matches.map((match) => {
    const feedback = normalizeMatchFeedbackState(feedbackByTargetPortalId.get(match.id) ?? null);
    return {
      ...match,
      score: Math.max(0, match.score + scoreDeltaForFeedback(feedback)),
      feedback,
    } satisfies FounderNetworkMatch;
  }))).slice(0, args.limit);
}

export function mapTenantFounderMatchEdgeToFounderNetworkMatch(args: {
  edge: TenantFounderMatchEdge;
  target: TenantPortfolioIndexRecord;
}) : Omit<FounderNetworkMatch, "feedback"> {
  return {
    id: args.target.portalId,
    slug: readString(args.target.portalSlug) ?? args.target.portalId,
    founderName: args.target.founderName ?? args.target.startupName,
    startupName: args.target.startupName,
    summary: args.target.headline,
    href: `/${readString(args.target.portalSlug) ?? args.target.portalId}`,
    score: args.edge.score,
    reasons: [...args.edge.reasons],
  };
}

export function mapDirectoryMatchToFounderNetworkMatch(match: AcceleratorNetworkDirectoryMatch): Omit<FounderNetworkMatch, "feedback"> {
  return {
    id: match.profile.id,
    slug: match.profile.slug,
    founderName: match.profile.founderName,
    startupName: match.profile.startupName,
    summary: match.relationshipSummary ?? match.profile.headline,
    href: `/${match.profile.slug}`,
    score: match.score,
    reasons: [...match.reasons],
  };
}

export function dedupeFounderNetworkRecords(
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
  sourcePortalId: string,
) {
  const sourceRecordFingerprint = (() => {
    const sourceRecord = (isTenantPortfolioIndex(index) ? index.records : index)
      .find((record) => record.portalId === sourcePortalId);
    return sourceRecord
      ? buildAcceleratorFounderStartupIdentityFingerprint({
          founderName: sourceRecord.founderName,
          startupName: sourceRecord.startupName,
          fallbackId: sourceRecord.portalId,
        })
      : null;
  })();

  return dedupeAcceleratorDiscoveryIdentityCandidates(
    (isTenantPortfolioIndex(index) ? index.records : index)
      .filter((record) => (
        record.portalId === sourcePortalId
        || buildAcceleratorFounderStartupIdentityFingerprint({
          founderName: record.founderName,
          startupName: record.startupName,
          fallbackId: record.portalId,
        }) !== sourceRecordFingerprint
      )),
    (record) => ({
      portalId: record.portalId,
      founderName: record.founderName,
      startupName: record.startupName,
      portalSource: record.portalSource ?? null,
      intakeReviewStatus: record.intakeReviewStatus ?? null,
      updatedAt: record.updatedAt,
      publishedAt: record.publishedAt,
    }),
  );
}
