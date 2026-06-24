import type {
  TenantFounderMatchEdge,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "./schema";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function clampTenantCapabilityScore(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function readTenantCapabilityDateValue(value: string | null) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isTenantPortfolioIndex(
  value: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
): value is TenantPortfolioIndex {
  return !Array.isArray(value);
}

export function resolveTenantPortfolioIndexRecords(
  input: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
) {
  return isTenantPortfolioIndex(input) ? [...input.records] : [...input];
}

export function buildTenantPortfolioIndexRecordMap(
  input: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
) {
  return new Map(
    resolveTenantPortfolioIndexRecords(input)
      .map((record) => [record.portalId, record] as const),
  );
}

export function filterTenantCapabilityRecords(
  input: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
) {
  const records = resolveTenantPortfolioIndexRecords(input);
  const seenPortalIds = new Set<string>();

  return records.filter((record) => {
    const portalId = readString(record.portalId);
    if (!portalId) return false;
    if (record.status === "archived") return false;
    if (seenPortalIds.has(portalId)) return false;
    seenPortalIds.add(portalId);
    return true;
  });
}

export function normalizeTenantCapabilitySignalValues(
  values: ReadonlyArray<string | null | undefined>,
) {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const value of values) {
    if (typeof value !== "string") continue;

    for (const entry of value.split(/\r?\n|,/g)) {
      const nextValue = entry.trim().toLowerCase();
      if (!nextValue || seen.has(nextValue)) continue;
      seen.add(nextValue);
      normalized.push(nextValue);
    }
  }

  return normalized;
}

export function intersectTenantCapabilitySignalValues(
  left: ReadonlyArray<string | null | undefined>,
  right: ReadonlyArray<string | null | undefined>,
) {
  const rightSet = new Set(normalizeTenantCapabilitySignalValues(right));

  return normalizeTenantCapabilitySignalValues(left)
    .filter((value) => rightSet.has(value));
}

export function humanizeTenantCapabilityValues(values: ReadonlyArray<string>) {
  return values
    .slice(0, 2)
    .map((value) => value.replace(/\b\w/g, (letter) => letter.toUpperCase()));
}

export function compareTenantFounderMatchEdgesForSource(args: {
  left: TenantFounderMatchEdge;
  right: TenantFounderMatchEdge;
  recordsByPortalId: ReadonlyMap<string, TenantPortfolioIndexRecord>;
}) {
  const leftTarget = args.recordsByPortalId.get(args.left.targetPortalId);
  const rightTarget = args.recordsByPortalId.get(args.right.targetPortalId);
  const leftName = leftTarget?.startupName ?? "";
  const rightName = rightTarget?.startupName ?? "";

  return args.right.score - args.left.score
    || (args.right.confidence ?? 0) - (args.left.confidence ?? 0)
    || leftName.localeCompare(rightName)
    || args.left.targetPortalId.localeCompare(args.right.targetPortalId);
}

export function compareTenantFounderMatchEdges(left: TenantFounderMatchEdge, right: TenantFounderMatchEdge) {
  return argsortTenantFounderMatchEdges(left, right);
}

function argsortTenantFounderMatchEdges(left: TenantFounderMatchEdge, right: TenantFounderMatchEdge) {
  return left.sourcePortalId.localeCompare(right.sourcePortalId)
    || right.score - left.score
    || (right.confidence ?? 0) - (left.confidence ?? 0)
    || left.targetPortalId.localeCompare(right.targetPortalId);
}

export function countTenantPortfolioIndexRecordSignalCategories(
  record: TenantPortfolioIndexRecord,
) {
  return [
    record.headline,
    record.founderBio,
    record.stage,
    record.founderLocation,
    record.industries.length > 0 ? "industries" : null,
    record.openTo.length > 0 ? "open_to" : null,
    record.supportAreas.length > 0 ? "support_areas" : null,
    record.expertiseOffered.length > 0 ? "expertise_offered" : null,
    record.mentorExpertise.length > 0 ? "mentor_expertise" : null,
    record.strengths.length > 0 ? "strengths" : null,
    record.growthAreas.length > 0 ? "growth_areas" : null,
    record.goals.length > 0 ? "goals" : null,
  ].filter(Boolean).length;
}

export function isLowSignalTenantPortfolioIndexRecord(record: TenantPortfolioIndexRecord) {
  return countTenantPortfolioIndexRecordSignalCategories(record) < 5;
}

export function readTenantCapabilityFreshnessWeight(args: {
  updatedAt: string | null;
  referenceAt?: string | null;
}) {
  const updatedAt = readTenantCapabilityDateValue(args.updatedAt);
  const referenceAt = readTenantCapabilityDateValue(args.referenceAt ?? args.updatedAt);
  if (!updatedAt || !referenceAt) return 0;

  const ageDays = Math.max(0, (referenceAt - updatedAt) / (24 * 60 * 60 * 1000));
  if (ageDays <= 45) return 1;
  if (ageDays <= 120) return 0;
  if (ageDays <= 240) return -1;
  return -2;
}

export function buildTenantTopicCounts(args: {
  records: ReadonlyArray<TenantPortfolioIndexRecord>;
  getSignals: (record: TenantPortfolioIndexRecord) => ReadonlyArray<string>;
}) {
  const counts = new Map<string, Set<string>>();

  for (const record of args.records) {
    const signals = normalizeTenantCapabilitySignalValues(args.getSignals(record));

    for (const signal of signals) {
      if (!counts.has(signal)) {
        counts.set(signal, new Set());
      }

      counts.get(signal)?.add(record.portalId);
    }
  }

  return [...counts.entries()]
    .map(([label, portalIds]) => ({
      label,
      portalIds: [...portalIds].sort((left, right) => left.localeCompare(right)),
      count: portalIds.size,
    }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label));
}
