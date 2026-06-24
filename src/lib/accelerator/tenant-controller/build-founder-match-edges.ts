import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { filterFounderMatchableAcceleratorRecords } from "@/lib/accelerator/admin-settings";
import {
  buildAcceleratorFounderStartupIdentityFingerprint,
  dedupeAcceleratorDiscoveryIdentityCandidates,
} from "@/lib/accelerator/discovery-identity";
import type { FounderHistoryProjection } from "@/lib/accelerator/founder-history";
import type {
  TenantFounderMatchEdge,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "./schema";
import { projectTenantPortfolioIndexRecordForDiscovery } from "@/lib/accelerator/trust-policy/discovery";
import {
  buildTenantPortfolioIndexRecordMap,
  compareTenantFounderMatchEdges,
  compareTenantFounderMatchEdgesForSource,
  filterTenantCapabilityRecords,
  isTenantPortfolioIndex,
} from "./capability-helpers";
import { buildFounderMatchEdge } from "./build-founder-match-edge-core";

function readGeneratedAt(
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
  generatedAt?: string | null,
) {
  if (generatedAt !== undefined) return generatedAt;
  return isTenantPortfolioIndex(index) ? index.generatedAt ?? null : null;
}

function buildRecordFingerprint(record: TenantPortfolioIndexRecord) {
  return buildAcceleratorFounderStartupIdentityFingerprint({
    founderName: record.founderName,
    startupName: record.startupName,
    fallbackId: record.portalId,
  });
}

export function buildTenantFounderMatchEdge(args: {
  source: TenantPortfolioIndexRecord;
  target: TenantPortfolioIndexRecord;
  generatedAt?: string | null;
  founderHistoryByPortalId?: ReadonlyMap<string, FounderHistoryProjection>;
}) : TenantFounderMatchEdge | null {
  return buildFounderMatchEdge({
    source: args.source,
    target: args.target,
    generatedAt: args.generatedAt ?? null,
    founderHistoryByPortalId: args.founderHistoryByPortalId,
  });
}

export function buildTenantFounderMatchEdges(args: {
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>;
  generatedAt?: string | null;
  settings?: AcceleratorAdminSettings | null;
  founderHistoryByPortalId?: ReadonlyMap<string, FounderHistoryProjection>;
}) {
  const eligibleRecords = args.settings
    ? filterFounderMatchableAcceleratorRecords(
        filterTenantCapabilityRecords(args.index),
        args.settings,
      )
    : filterTenantCapabilityRecords(args.index);
  const records = eligibleRecords
    .map((record) => projectTenantPortfolioIndexRecordForDiscovery({
      record,
      audience: "tenant_member",
    }));
  const generatedAt = readGeneratedAt(args.index, args.generatedAt);
  const edges: TenantFounderMatchEdge[] = [];
  const seen = new Set<string>();

  for (const source of records) {
    const sourceFingerprint = buildRecordFingerprint(source);
    const targets = dedupeAcceleratorDiscoveryIdentityCandidates(
      records.filter((target) => (
        target.portalId !== source.portalId
        && buildRecordFingerprint(target) !== sourceFingerprint
      )),
      (target) => ({
        portalId: target.portalId,
        founderName: target.founderName,
        startupName: target.startupName,
        portalSource: target.portalSource ?? null,
        intakeReviewStatus: target.intakeReviewStatus ?? null,
        updatedAt: target.updatedAt,
        publishedAt: target.publishedAt,
      }),
    );

    for (const target of targets) {
      const edge = buildFounderMatchEdge({
        source,
        target,
        generatedAt,
        founderHistoryByPortalId: args.founderHistoryByPortalId,
      });

      if (!edge) continue;

      const key = `${edge.sourcePortalId}:${edge.targetPortalId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push(edge);
    }
  }

  return [...edges].sort(compareTenantFounderMatchEdges);
}

export function buildTenantFounderMatchEdgesForSourcePortal(args: {
  sourcePortalId: string;
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>;
  edges?: ReadonlyArray<TenantFounderMatchEdge>;
  limit?: number;
  settings?: AcceleratorAdminSettings | null;
  founderHistoryByPortalId?: ReadonlyMap<string, FounderHistoryProjection>;
}) {
  const eligiblePortalIds = args.settings
    ? new Set(
        filterFounderMatchableAcceleratorRecords(
          filterTenantCapabilityRecords(args.index),
          args.settings,
        ).map((record) => record.portalId),
      )
    : null;
  const edges = args.settings
    ? args.edges?.filter((edge) => (
        eligiblePortalIds?.has(edge.sourcePortalId)
        && eligiblePortalIds?.has(edge.targetPortalId)
      )) ?? buildTenantFounderMatchEdges({
        index: args.index,
        settings: args.settings,
        founderHistoryByPortalId: args.founderHistoryByPortalId,
      })
    : args.edges ?? buildTenantFounderMatchEdges({
        index: args.index,
        founderHistoryByPortalId: args.founderHistoryByPortalId,
      });
  const recordsByPortalId = buildTenantPortfolioIndexRecordMap(args.index);
  const sourceRecord = recordsByPortalId.get(args.sourcePortalId);
  const sourceFingerprint = sourceRecord ? buildRecordFingerprint(sourceRecord) : null;
  const seenFingerprints = new Set<string>();

  return edges
    .filter((edge) => edge.sourcePortalId === args.sourcePortalId)
    .sort((left, right) => compareTenantFounderMatchEdgesForSource({
      left,
      right,
      recordsByPortalId,
    }))
    .filter((edge) => {
      const targetRecord = recordsByPortalId.get(edge.targetPortalId);
      if (!targetRecord) return false;

      const fingerprint = buildRecordFingerprint(targetRecord);
      if (sourceFingerprint && fingerprint === sourceFingerprint) {
        return false;
      }
      if (seenFingerprints.has(fingerprint)) {
        return false;
      }

      seenFingerprints.add(fingerprint);
      return true;
    })
    .slice(0, args.limit ?? 6);
}
