import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { filterMatchableAcceleratorRecords } from "@/lib/accelerator/admin-settings";
import {
  filterTenantCapabilityRecords,
  humanizeTenantCapabilityValues,
  intersectTenantCapabilitySignalValues,
  isLowSignalTenantPortfolioIndexRecord,
  isTenantPortfolioIndex,
  normalizeTenantCapabilitySignalValues,
  readTenantCapabilityFreshnessWeight,
} from "./capability-helpers";
import type {
  TenantMentorMatchEdge,
  TenantMentorProfile,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "./schema";
import {
  buildMentorMatchConfidence,
  FOUNDER_NEED_FIELD_KEYS,
  readFounderNeedSignals,
  readMentorStrengthSignals,
  readNormalizedStage,
  wasFieldGroupUpdatedRecently,
} from "./build-mentor-match-edges-helpers";

function readGeneratedAt(
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
  generatedAt?: string | null,
) {
  if (generatedAt !== undefined) return generatedAt;
  return isTenantPortfolioIndex(index) ? index.generatedAt ?? null : null;
}

function compareTenantMentorMatchEdges(left: TenantMentorMatchEdge, right: TenantMentorMatchEdge) {
  return right.score - left.score
    || (right.confidence ?? 0) - (left.confidence ?? 0)
    || left.mentorId.localeCompare(right.mentorId);
}

export function buildTenantMentorMatchEdge(args: {
  founder: TenantPortfolioIndexRecord;
  mentor: TenantMentorProfile;
  generatedAt?: string | null;
}) : TenantMentorMatchEdge | null {
  if (args.founder.tenantId !== args.mentor.tenantId) {
    return null;
  }

  const needMatches = intersectTenantCapabilitySignalValues(
    readFounderNeedSignals(args.founder),
    readMentorStrengthSignals(args.mentor),
  );
  const industryMatches = intersectTenantCapabilitySignalValues(
    args.founder.industries,
    args.mentor.industries,
  );
  const stage = readNormalizedStage(args.founder);
  const stageFit = Boolean(
    stage
    && normalizeTenantCapabilitySignalValues(args.mentor.compatibleStages).includes(stage),
  );
  const freshnessWeight = readTenantCapabilityFreshnessWeight({
    updatedAt: args.mentor.updatedAt,
    referenceAt: args.generatedAt ?? args.founder.updatedAt ?? args.mentor.updatedAt,
  });
  const availabilityWeight = args.mentor.availability === "available"
    ? 2
    : args.mentor.availability === "limited"
      ? 0
      : -3;
  const capacityWeight = typeof args.mentor.capacity === "number" && args.mentor.capacity > 0 ? 1 : 0;
  const lowSignalPenalty = isLowSignalTenantPortfolioIndexRecord(args.founder) ? 1 : 0;
  const founderNeedsRecentlyUpdated = wasFieldGroupUpdatedRecently({
    record: args.founder,
    fieldKeys: FOUNDER_NEED_FIELD_KEYS,
    referenceAt: args.generatedAt ?? args.founder.updatedAt ?? args.mentor.updatedAt,
  });
  const score = Math.max(0, (
    needMatches.length * 5
    + industryMatches.length * 3
    + (stageFit ? 2 : 0)
    + availabilityWeight
    + capacityWeight
    + freshnessWeight
    - lowSignalPenalty
  ));

  if (score <= 0) {
    return null;
  }

  const reasons: Array<{ text: string; weight: number; signals: string[] }> = [];

  if (founderNeedsRecentlyUpdated && needMatches.length > 0) {
    reasons.push({
      weight: 7,
      text: `Recent founder ask: ${humanizeTenantCapabilityValues(needMatches).join(" / ")}`,
      signals: needMatches.map((value) => `recent_founder_ask:${value}`),
    });
  }

  if (needMatches.length > 0) {
    reasons.push({
      weight: 6,
      text: `Can advise on ${humanizeTenantCapabilityValues(needMatches).join(" / ")} right now`,
      signals: needMatches.map((value) => `mentor_fit:${value}`),
    });
  }

  if (industryMatches.length > 0) {
    reasons.push({
      weight: 4,
      text: `Relevant industry context: ${humanizeTenantCapabilityValues(industryMatches).join(" / ")}`,
      signals: industryMatches.map((value) => `industry:${value}`),
    });
  }

  if (stageFit) {
    reasons.push({
      weight: 3,
      text: `Experienced with ${args.founder.stage ?? "this"}-stage founders`,
      signals: [`stage:${stage}`],
    });
  }

  if (args.mentor.availability === "available") {
    reasons.push({
      weight: 2,
      text: "Currently available for active mentor support",
      signals: ["availability:available"],
    });
  } else if (args.mentor.availability === "limited") {
    reasons.push({
      weight: 1,
      text: "Has limited mentor capacity right now",
      signals: ["availability:limited"],
    });
  }

  const matchedSignals = [...new Set(reasons.flatMap((entry) => entry.signals))];
  const confidence = buildMentorMatchConfidence({
    score,
    matchedSignalCount: matchedSignals.length,
    freshnessWeight,
    stageFit,
    lowSignal: lowSignalPenalty > 0,
    availability: args.mentor.availability,
  });

  return {
    tenantId: args.founder.tenantId,
    founderPortalId: args.founder.portalId,
    mentorId: args.mentor.mentorId,
    score,
    reasons: reasons
      .sort((left, right) => right.weight - left.weight || left.text.localeCompare(right.text))
      .slice(0, 3)
      .map((entry) => entry.text),
    matchedSignals,
    generatedAt: args.generatedAt ?? null,
    inferenceMode: "rules",
    confidence,
  };
}

export function buildTenantMentorMatchEdges(args: {
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>;
  mentors: ReadonlyArray<TenantMentorProfile>;
  generatedAt?: string | null;
  settings?: AcceleratorAdminSettings | null;
}) {
  const records = args.settings
    ? filterMatchableAcceleratorRecords(
        filterTenantCapabilityRecords(args.index),
        args.settings,
      )
    : filterTenantCapabilityRecords(args.index);
  const generatedAt = readGeneratedAt(args.index, args.generatedAt);
  const edges: TenantMentorMatchEdge[] = [];

  for (const founder of records) {
    for (const mentor of args.mentors) {
      const edge = buildTenantMentorMatchEdge({
        founder,
        mentor,
        generatedAt,
      });

      if (edge) {
        edges.push(edge);
      }
    }
  }

  return edges.sort((left, right) => (
    left.founderPortalId.localeCompare(right.founderPortalId)
    || compareTenantMentorMatchEdges(left, right)
  ));
}

export function buildTenantMentorMatchEdgesForFounder(args: {
  founderPortalId: string;
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>;
  mentors: ReadonlyArray<TenantMentorProfile>;
  edges?: ReadonlyArray<TenantMentorMatchEdge>;
  limit?: number;
  settings?: AcceleratorAdminSettings | null;
}) {
  const eligibleFounderPortalIds = args.settings
    ? new Set(
        filterMatchableAcceleratorRecords(
          filterTenantCapabilityRecords(args.index),
          args.settings,
        ).map((record) => record.portalId),
      )
    : null;
  const edges = args.settings
    ? args.edges?.filter((edge) => eligibleFounderPortalIds?.has(edge.founderPortalId))
      ?? buildTenantMentorMatchEdges({
        index: args.index,
        mentors: args.mentors,
        settings: args.settings,
      })
    : args.edges ?? buildTenantMentorMatchEdges({
        index: args.index,
        mentors: args.mentors,
      });

  return edges
    .filter((edge) => edge.founderPortalId === args.founderPortalId)
    .sort(compareTenantMentorMatchEdges)
    .slice(0, args.limit ?? 3);
}
