import type { AcceleratorPortalIntakeReviewStatus } from "@/lib/accelerator/intake-review";

const DEMO_PORTAL_SOURCES = new Set([
  "bfn_demo_seed_v1",
]);

export type AcceleratorDiscoveryIdentityCandidate = {
  portalId: string;
  founderName?: string | null;
  startupName?: string | null;
  portalSource?: string | null;
  intakeReviewStatus?: AcceleratorPortalIntakeReviewStatus | null;
  updatedAt?: string | null;
  publishedAt?: string | null;
};

export type AcceleratorDiscoveryIdentityGroup<T> = {
  fingerprint: string;
  keep: T;
  duplicates: T[];
  items: T[];
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readDateValue(value: string | null | undefined) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeIdentityFragment(value: string | null | undefined) {
  const normalized = readString(value)
    ?.toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

  return normalized && normalized.length > 0 ? normalized : null;
}

function isDemoPortalSource(value: string | null | undefined) {
  const normalized = normalizeIdentityFragment(value);
  return normalized ? DEMO_PORTAL_SOURCES.has(normalized) : false;
}

function readIntakeReviewPriority(value: AcceleratorPortalIntakeReviewStatus | null | undefined) {
  switch (value) {
    case "approved":
      return 2;
    case "pending":
      return 1;
    default:
      return 0;
  }
}

export function buildAcceleratorFounderStartupIdentityFingerprint(args: {
  founderName?: string | null;
  startupName?: string | null;
  fallbackId?: string | null;
}) {
  const founder = normalizeIdentityFragment(args.founderName);
  const startup = normalizeIdentityFragment(args.startupName);

  if (!founder && !startup) {
    const fallbackId = normalizeIdentityFragment(args.fallbackId) ?? "unknown";
    return `portal:${fallbackId}`;
  }

  return `${founder ?? "_"}::${startup ?? "_"}`;
}

export function compareAcceleratorDiscoveryIdentityCandidates(
  left: AcceleratorDiscoveryIdentityCandidate,
  right: AcceleratorDiscoveryIdentityCandidate,
) {
  const sourceDelta = Number(isDemoPortalSource(left.portalSource)) - Number(isDemoPortalSource(right.portalSource));
  if (sourceDelta !== 0) {
    return sourceDelta;
  }

  const reviewDelta = readIntakeReviewPriority(right.intakeReviewStatus) - readIntakeReviewPriority(left.intakeReviewStatus);
  if (reviewDelta !== 0) {
    return reviewDelta;
  }

  const updatedDelta = readDateValue(right.updatedAt) - readDateValue(left.updatedAt);
  if (updatedDelta !== 0) {
    return updatedDelta;
  }

  const publishedDelta = readDateValue(right.publishedAt) - readDateValue(left.publishedAt);
  if (publishedDelta !== 0) {
    return publishedDelta;
  }

  return left.portalId.localeCompare(right.portalId);
}

export function groupAcceleratorDiscoveryIdentityCandidates<T>(
  items: readonly T[],
  project: (item: T) => AcceleratorDiscoveryIdentityCandidate,
) {
  const itemsByFingerprint = new Map<string, T[]>();

  for (const item of items) {
    const candidate = project(item);
    const fingerprint = buildAcceleratorFounderStartupIdentityFingerprint({
      founderName: candidate.founderName,
      startupName: candidate.startupName,
      fallbackId: candidate.portalId,
    });
    const bucket = itemsByFingerprint.get(fingerprint) ?? [];
    bucket.push(item);
    itemsByFingerprint.set(fingerprint, bucket);
  }

  return [...itemsByFingerprint.entries()]
    .map(([fingerprint, groupedItems]) => {
      const sortedItems = [...groupedItems].sort((left, right) => (
        compareAcceleratorDiscoveryIdentityCandidates(project(left), project(right))
      ));

      return {
        fingerprint,
        keep: sortedItems[0] as T,
        duplicates: sortedItems.slice(1),
        items: sortedItems,
      } satisfies AcceleratorDiscoveryIdentityGroup<T>;
    })
    .sort((left, right) => (
      compareAcceleratorDiscoveryIdentityCandidates(project(left.keep), project(right.keep))
    ));
}

export function dedupeAcceleratorDiscoveryIdentityCandidates<T>(
  items: readonly T[],
  project: (item: T) => AcceleratorDiscoveryIdentityCandidate,
) {
  return groupAcceleratorDiscoveryIdentityCandidates(items, project).map((group) => group.keep);
}
