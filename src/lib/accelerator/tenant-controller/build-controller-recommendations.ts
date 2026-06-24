import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { shouldPromptFounderToFillSparseAcceleratorProfile } from "@/lib/accelerator/admin-settings";
import { buildTenantCohortInsights, collectLowSignalTenantPortfolioIndexRecords } from "./build-cohort-insights";
import { buildTenantFounderMatchEdges } from "./build-founder-match-edges";
import { buildTenantMentorMatchEdges } from "./build-mentor-match-edges";
import {
  buildFounderIntroCandidates,
} from "./build-controller-recommendations-helpers";
import {
  buildTenantPortfolioIndexRecordMap,
  filterTenantCapabilityRecords,
  isTenantPortfolioIndex,
} from "./capability-helpers";
import type {
  TenantControllerInsight,
  TenantControllerRecommendation,
  TenantFounderMatchEdge,
  TenantMentorMatchEdge,
  TenantMentorProfile,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "./schema";

function readGeneratedAt(
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>,
  generatedAt?: string | null,
) {
  if (generatedAt !== undefined) return generatedAt;
  return isTenantPortfolioIndex(index) ? index.generatedAt ?? null : null;
}

function buildFounderIntroRecommendations(args: {
  recordsByPortalId: ReadonlyMap<string, TenantPortfolioIndexRecord>;
  matchEdges: ReadonlyArray<TenantFounderMatchEdge>;
  generatedAt: string | null;
}) : TenantControllerRecommendation[] {
  return buildFounderIntroCandidates(args)
    .slice(0, 3)
    .map((candidate) => ({
      tenantId: candidate.left.tenantId,
      capability: "founder_matching",
      action: `Propose a founder intro between ${candidate.left.startupName} and ${candidate.right.startupName}`,
      rationale: candidate.reasons.length > 0
        ? `${candidate.left.startupName} and ${candidate.right.startupName} show clear two-way value: ${candidate.reasons.join("; ").toLowerCase()}.`
        : `${candidate.left.startupName} and ${candidate.right.startupName} show a strong mutual portfolio fit right now.`,
      relatedPortalIds: candidate.pairPortalIds,
      generatedAt: args.generatedAt,
      writePolicy: "propose_only",
      confidence: candidate.confidence,
    } satisfies TenantControllerRecommendation));
}

function buildMentorRecommendations(args: {
  recordsByPortalId: ReadonlyMap<string, TenantPortfolioIndexRecord>;
  mentors: ReadonlyArray<TenantMentorProfile>;
  mentorMatches: ReadonlyArray<TenantMentorMatchEdge>;
  generatedAt: string | null;
}) : TenantControllerRecommendation[] {
  const mentorById = new Map(args.mentors.map((mentor) => [mentor.mentorId, mentor] as const));
  const bestMatchByFounder = new Map<string, TenantMentorMatchEdge>();

  for (const edge of args.mentorMatches) {
    const current = bestMatchByFounder.get(edge.founderPortalId);
    if (!current || edge.score > current.score || (edge.confidence ?? 0) > (current.confidence ?? 0)) {
      bestMatchByFounder.set(edge.founderPortalId, edge);
    }
  }

  return [...bestMatchByFounder.values()]
    .filter((edge) => edge.score >= 10 && (edge.confidence ?? 0) >= 0.55)
    .sort((left, right) => right.score - left.score
      || (right.confidence ?? 0) - (left.confidence ?? 0)
      || left.founderPortalId.localeCompare(right.founderPortalId))
    .slice(0, 3)
    .reduce<TenantControllerRecommendation[]>((recommendations, edge) => {
      const founder = args.recordsByPortalId.get(edge.founderPortalId);
      const mentor = mentorById.get(edge.mentorId);
      if (!founder || !mentor) return recommendations;

      recommendations.push({
        tenantId: founder.tenantId,
        capability: "mentor_matching",
        action: `Recommend ${mentor.mentorName} for ${founder.startupName}`,
        rationale: edge.reasons.length > 0
          ? `${mentor.mentorName} stands out for ${founder.startupName} because ${edge.reasons.join("; ").toLowerCase()}.`
          : `${mentor.mentorName} is a strong mentor fit for ${founder.startupName}.`,
        relatedPortalIds: [founder.portalId],
        generatedAt: args.generatedAt,
        writePolicy: "propose_only",
        confidence: edge.confidence ?? null,
      });

      return recommendations;
    }, []);
}

function buildClusterRecommendations(args: {
  insights: ReadonlyArray<TenantControllerInsight>;
  tenantId: string;
  generatedAt: string | null;
}) : TenantControllerRecommendation[] {
  const needClusters = args.insights
    .filter((insight) => insight.capability === "cohort_gap_analysis" && insight.title.startsWith("Common need cluster:"))
    .slice(0, 2);

  return needClusters.map((insight) => {
    const topic = insight.title.replace("Common need cluster:", "").trim();

    return {
      tenantId: args.tenantId,
      capability: "cohort_gap_analysis" as const,
      action: `Plan a cohort resource for ${topic}`,
      rationale: insight.summary,
      relatedPortalIds: insight.relatedPortalIds,
      generatedAt: args.generatedAt,
      writePolicy: "propose_only" as const,
      confidence: 0.76,
    } satisfies TenantControllerRecommendation;
  });
}

function buildLowSignalRecommendations(args: {
  records: ReadonlyArray<TenantPortfolioIndexRecord>;
  generatedAt: string | null;
  settings?: AcceleratorAdminSettings | null;
}) : TenantControllerRecommendation[] {
  if (args.settings && !args.settings.promptSparseProfiles) {
    return [];
  }

  return collectLowSignalTenantPortfolioIndexRecords(args.records)
    .filter((record) => (
      args.settings
        ? shouldPromptFounderToFillSparseAcceleratorProfile(record, args.settings)
        : true
    ))
    .slice(0, 3)
    .map((record) => ({
      tenantId: record.tenantId,
      capability: "operator_alerts" as const,
      action: `Ask ${record.startupName} to complete networking profile signals`,
      rationale: `${record.startupName} is missing enough portfolio signals to support reliable cohort matching and recommendations.`,
      relatedPortalIds: [record.portalId],
      targetWidgetId: "open_to",
      generatedAt: args.generatedAt,
      writePolicy: "propose_only" as const,
      confidence: 0.88,
    } satisfies TenantControllerRecommendation));
}

function compareTenantControllerRecommendations(
  left: TenantControllerRecommendation,
  right: TenantControllerRecommendation,
) {
  return left.capability.localeCompare(right.capability)
    || left.action.localeCompare(right.action)
    || left.relatedPortalIds.join(":").localeCompare(right.relatedPortalIds.join(":"));
}

export function buildTenantControllerRecommendations(args: {
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>;
  mentors?: ReadonlyArray<TenantMentorProfile>;
  matchEdges?: ReadonlyArray<TenantFounderMatchEdge>;
  mentorMatches?: ReadonlyArray<TenantMentorMatchEdge>;
  insights?: ReadonlyArray<TenantControllerInsight>;
  generatedAt?: string | null;
  settings?: AcceleratorAdminSettings | null;
}) : TenantControllerRecommendation[] {
  const records = filterTenantCapabilityRecords(args.index);
  const generatedAt = readGeneratedAt(args.index, args.generatedAt);
  const matchEdges = args.settings
    ? buildTenantFounderMatchEdges({
        index: records,
        generatedAt,
        settings: args.settings,
      })
    : args.matchEdges ?? buildTenantFounderMatchEdges({
        index: records,
        generatedAt,
      });
  const mentorMatches = args.mentors
    ? args.settings
      ? buildTenantMentorMatchEdges({
          index: records,
          mentors: args.mentors,
          generatedAt,
          settings: args.settings,
        })
      : args.mentorMatches ?? buildTenantMentorMatchEdges({
          index: records,
          mentors: args.mentors,
          generatedAt,
        })
    : [];
  const insights = args.insights ?? buildTenantCohortInsights({
    index: records,
    generatedAt,
  });
  const recordsByPortalId = buildTenantPortfolioIndexRecordMap(records);
  const tenantId = records[0]?.tenantId ?? "";

  return [
    ...buildFounderIntroRecommendations({
      recordsByPortalId,
      matchEdges,
      generatedAt,
    }),
    ...(args.mentors ? buildMentorRecommendations({
      recordsByPortalId,
      mentors: args.mentors,
      mentorMatches,
      generatedAt,
    }) : []),
    ...buildClusterRecommendations({
      insights,
      tenantId,
      generatedAt,
    }),
    ...buildLowSignalRecommendations({
      records,
      generatedAt,
      settings: args.settings,
    }),
  ].sort(compareTenantControllerRecommendations);
}
