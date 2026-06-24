import type {
  TenantControllerInsight,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "./schema";
import {
  buildTenantTopicCounts,
  countTenantPortfolioIndexRecordSignalCategories,
  filterTenantCapabilityRecords,
  humanizeTenantCapabilityValues,
  isLowSignalTenantPortfolioIndexRecord as isSharedLowSignalTenantPortfolioIndexRecord,
  isTenantPortfolioIndex,
} from "./capability-helpers";

function readGeneratedAt(
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
  generatedAt?: string | null,
) {
  if (generatedAt !== undefined) return generatedAt;
  return isTenantPortfolioIndex(index) ? index.generatedAt ?? null : null;
}

export function isLowSignalTenantPortfolioIndexRecord(
  record: TenantPortfolioIndexRecord,
) {
  return isSharedLowSignalTenantPortfolioIndexRecord(record)
    || countTenantPortfolioIndexRecordSignalCategories(record) < 5;
}

export function collectLowSignalTenantPortfolioIndexRecords(
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
) {
  return filterTenantCapabilityRecords(index)
    .filter(isLowSignalTenantPortfolioIndexRecord)
    .sort((left, right) => left.startupName.localeCompare(right.startupName) || left.portalId.localeCompare(right.portalId));
}

function buildNeedClusterInsights(args: {
  records: ReadonlyArray<TenantPortfolioIndexRecord>;
  generatedAt: string | null;
}) {
  return buildTenantTopicCounts({
    records: args.records,
    getSignals: (record) => [...record.supportAreas, ...record.growthAreas],
  })
    .filter((entry) => entry.count >= 2)
    .slice(0, 3)
    .map((entry) => ({
      tenantId: args.records[0]?.tenantId ?? "",
      capability: "cohort_gap_analysis" as const,
      title: `Common need cluster: ${humanizeTenantCapabilityValues([entry.label])[0] ?? entry.label}`,
      summary: `${entry.count} portfolio records are asking for support related to ${entry.label}. Consider a shared operator resource or cohort session.`,
      priority: entry.count >= 3 ? "high" as const : "medium" as const,
      relatedPortalIds: entry.portalIds,
      generatedAt: args.generatedAt,
      inferenceMode: "rules" as const,
    } satisfies TenantControllerInsight));
}

function buildExpertiseClusterInsights(args: {
  records: ReadonlyArray<TenantPortfolioIndexRecord>;
  generatedAt: string | null;
}) {
  return buildTenantTopicCounts({
    records: args.records,
    getSignals: (record) => [...record.expertiseOffered, ...record.mentorExpertise, ...record.strengths],
  })
    .filter((entry) => entry.count >= 2)
    .slice(0, 3)
    .map((entry) => ({
      tenantId: args.records[0]?.tenantId ?? "",
      capability: "cohort_gap_analysis" as const,
      title: `Expertise cluster: ${humanizeTenantCapabilityValues([entry.label])[0] ?? entry.label}`,
      summary: `${entry.count} portfolio records can offer support on ${entry.label}. This is a good candidate for founder-to-founder exchange.`,
      priority: entry.count >= 3 ? "medium" as const : "low" as const,
      relatedPortalIds: entry.portalIds,
      generatedAt: args.generatedAt,
      inferenceMode: "rules" as const,
    } satisfies TenantControllerInsight));
}

function buildLowSignalInsight(args: {
  records: ReadonlyArray<TenantPortfolioIndexRecord>;
  generatedAt: string | null;
}) {
  const sparseRecords = args.records
    .filter(isLowSignalTenantPortfolioIndexRecord)
    .sort((left, right) => left.startupName.localeCompare(right.startupName) || left.portalId.localeCompare(right.portalId));

  if (sparseRecords.length === 0) {
    return [];
  }

  return [{
    tenantId: sparseRecords[0]?.tenantId ?? "",
    capability: "operator_alerts" as const,
    title: "Low-signal founder profiles need enrichment",
    summary: `${sparseRecords.length} portfolio records do not yet have enough normalized signals for reliable tenant matching.`,
    priority: "high" as const,
    relatedPortalIds: sparseRecords.map((record) => record.portalId),
    generatedAt: args.generatedAt,
    inferenceMode: "rules" as const,
  } satisfies TenantControllerInsight];
}

function compareTenantControllerInsights(left: TenantControllerInsight, right: TenantControllerInsight) {
  const priorityRank = {
    high: 0,
    medium: 1,
    low: 2,
  } satisfies Record<TenantControllerInsight["priority"], number>;

  return priorityRank[left.priority] - priorityRank[right.priority]
    || left.title.localeCompare(right.title)
    || left.relatedPortalIds.join(":").localeCompare(right.relatedPortalIds.join(":"));
}

export function buildTenantCohortInsights(args: {
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>;
  generatedAt?: string | null;
}) {
  const records = filterTenantCapabilityRecords(args.index);
  const generatedAt = readGeneratedAt(args.index, args.generatedAt);

  return [
    ...buildNeedClusterInsights({ records, generatedAt }),
    ...buildExpertiseClusterInsights({ records, generatedAt }),
    ...buildLowSignalInsight({ records, generatedAt }),
  ].sort(compareTenantControllerInsights);
}
