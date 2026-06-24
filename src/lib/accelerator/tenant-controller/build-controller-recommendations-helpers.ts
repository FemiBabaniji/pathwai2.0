import { isLowSignalTenantPortfolioIndexRecord } from "./capability-helpers";
import type {
  TenantFounderMatchEdge,
  TenantPortfolioIndexRecord,
} from "./schema";

type FounderIntroCandidate = {
  pairPortalIds: [string, string];
  left: TenantPortfolioIndexRecord;
  right: TenantPortfolioIndexRecord;
  forward: TenantFounderMatchEdge | null;
  reverse: TenantFounderMatchEdge | null;
  qualityScore: number;
  confidence: number;
  reasons: string[];
};

function roundConfidence(value: number) {
  return Math.round(value * 100) / 100;
}

export function buildFounderIntroCandidates(args: {
  recordsByPortalId: ReadonlyMap<string, TenantPortfolioIndexRecord>;
  matchEdges: ReadonlyArray<TenantFounderMatchEdge>;
}) {
  const edgesByKey = new Map<string, TenantFounderMatchEdge>();
  const pairCandidates: FounderIntroCandidate[] = [];

  for (const edge of args.matchEdges) {
    edgesByKey.set(`${edge.sourcePortalId}:${edge.targetPortalId}`, edge);
  }

  const seenPairs = new Set<string>();
  for (const edge of args.matchEdges) {
    const pairPortalIds = [edge.sourcePortalId, edge.targetPortalId]
      .sort((left, right) => left.localeCompare(right)) as [string, string];
    const pairKey = pairPortalIds.join(":");
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);

    const left = args.recordsByPortalId.get(pairPortalIds[0]);
    const right = args.recordsByPortalId.get(pairPortalIds[1]);
    if (!left || !right) continue;

    const forward = edgesByKey.get(`${pairPortalIds[0]}:${pairPortalIds[1]}`) ?? null;
    const reverse = edgesByKey.get(`${pairPortalIds[1]}:${pairPortalIds[0]}`) ?? null;
    const combinedScore = (forward?.score ?? 0) + (reverse?.score ?? 0);
    const complementarityCount = [
      ...(forward?.matchedSignals ?? []),
      ...(reverse?.matchedSignals ?? []),
    ].filter((signal) => signal.startsWith("need_to_offer:")).length;
    const mutualFitBonus = forward && reverse ? 4 : 0;
    const lowSignalPenalty = (
      isLowSignalTenantPortfolioIndexRecord(left)
      || isLowSignalTenantPortfolioIndexRecord(right)
    ) ? 4 : 0;
    const confidence = roundConfidence(Math.min(0.98, Math.max(
      0.12,
      forward && reverse
        ? (((forward.confidence ?? 0) + (reverse.confidence ?? 0)) / 2) + 0.06
        : (forward?.confidence ?? reverse?.confidence ?? 0.12),
    )));
    const qualityScore = combinedScore + (complementarityCount * 2) + mutualFitBonus - lowSignalPenalty;
    const reasons = [...new Set([
      ...(forward?.reasons ?? []),
      ...(reverse?.reasons ?? []),
    ])].slice(0, 3);

    pairCandidates.push({
      pairPortalIds,
      left,
      right,
      forward,
      reverse,
      qualityScore,
      confidence,
      reasons,
    });
  }

  return pairCandidates
    .filter((candidate) => candidate.qualityScore >= 24 && candidate.confidence >= 0.6)
    .sort((left, right) => right.qualityScore - left.qualityScore
      || right.confidence - left.confidence
      || left.pairPortalIds.join(":").localeCompare(right.pairPortalIds.join(":")));
}
