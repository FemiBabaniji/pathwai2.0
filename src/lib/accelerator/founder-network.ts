import {
  filterFounderMatchEdgesByAcceleratorAdminSettings,
  type AcceleratorAdminSettings,
} from "@/lib/accelerator/admin-settings";
import { buildTenantFounderMatchEdgesForSourcePortal } from "@/lib/accelerator/tenant-controller/build-founder-match-edges";
import type {
  TenantFounderMatchEdge,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import { buildAcceleratorNetworkDirectoryRuleMatches } from "@/lib/accelerator/network-directory/build-surface-matches";
import { inferAcceleratorNetworkDirectoryMatches } from "@/lib/accelerator/network-directory/inference";
import { mapTenantPortfolioIndexRecordToNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/load";
import type {
  PortfolioMatchFeedback,
} from "@/lib/accelerator/portfolio/schema";
import {
  dedupeFounderNetworkRecords,
  finalizeFounderNetworkMatches,
  mapDirectoryMatchToFounderNetworkMatch,
  mapTenantFounderMatchEdgeToFounderNetworkMatch,
  type FounderNetworkMatch,
} from "./founder-network-helpers";
export type {
  FounderNetworkMatch,
  FounderNetworkMatchFeedbackState,
} from "./founder-network-helpers";

export function buildFounderNetworkMatches(args: {
  current: TenantPortfolioIndexRecord;
  candidates: ReadonlyArray<TenantPortfolioIndexRecord>;
  feedback?: readonly PortfolioMatchFeedback[] | null;
  settings?: AcceleratorAdminSettings | null;
  limit?: number;
}) {
  const records = [
    args.current,
    ...args.candidates.filter((candidate) => candidate.portalId !== args.current.portalId),
  ];
  const recordsByPortalId = new Map(records.map((record) => [record.portalId, record] as const));
  const rawEdges = buildTenantFounderMatchEdgesForSourcePortal({
    sourcePortalId: args.current.portalId,
    index: records,
    settings: args.settings,
  });
  const edges = args.settings
    ? filterFounderMatchEdgesByAcceleratorAdminSettings(rawEdges, args.settings)
    : rawEdges;
  const rawMatches = edges.reduce<Array<Omit<FounderNetworkMatch, "feedback">>>((matches, edge) => {
    const target = recordsByPortalId.get(edge.targetPortalId);
    if (!target) {
      return matches;
    }

    matches.push(mapTenantFounderMatchEdgeToFounderNetworkMatch({
      edge,
      target,
    }));

    return matches;
  }, []);

  return finalizeFounderNetworkMatches({
    sourcePortalId: args.current.portalId,
    matches: rawMatches,
    feedback: args.feedback,
    limit: args.limit ?? 6,
  });
}

export function buildFounderNetworkMatchesForPortal(args: {
  sourcePortalId: string;
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>;
  edges?: ReadonlyArray<TenantFounderMatchEdge>;
  feedback?: readonly PortfolioMatchFeedback[] | null;
  settings?: AcceleratorAdminSettings | null;
  limit?: number;
}) {
  const records = dedupeFounderNetworkRecords(args.index, args.sourcePortalId);
  const recordsByPortalId = new Map(records.map((record) => [record.portalId, record] as const));
  const rawEdges = buildTenantFounderMatchEdgesForSourcePortal({
    sourcePortalId: args.sourcePortalId,
    index: args.index,
    edges: args.edges,
    settings: args.settings,
  });
  const edges = args.settings
    ? filterFounderMatchEdgesByAcceleratorAdminSettings(rawEdges, args.settings)
    : rawEdges;
  const rawMatches = edges.reduce<Array<Omit<FounderNetworkMatch, "feedback">>>((matches, edge) => {
    const target = recordsByPortalId.get(edge.targetPortalId);
    if (!target) {
      return matches;
    }

    matches.push(mapTenantFounderMatchEdgeToFounderNetworkMatch({
      edge,
      target,
    }));

    return matches;
  }, []);

  return finalizeFounderNetworkMatches({
    sourcePortalId: args.sourcePortalId,
    matches: rawMatches,
    feedback: args.feedback,
    limit: args.limit ?? 6,
  });
}

export function composeFounderNetworkAnswer(args: {
  founderName: string;
  message: string | null;
  matches: FounderNetworkMatch[];
}) {
  if (args.matches.length === 0) {
    return `${args.founderName} does not have any strong portfolio matches yet. Add more industries, open-to signals, or support areas to improve matching.`;
  }

  const lead = args.message
    ? `Based on "${args.message}", these are the strongest founder matches I found in the portfolio.`
    : "These are the strongest founder matches I found in the portfolio right now.";

  const detail = args.matches.slice(0, 3).map((match) => {
    const reasonText = match.reasons.length > 0
      ? match.reasons.join("; ").toLowerCase()
      : "general portfolio fit";
    return `${match.founderName} at ${match.startupName} stands out because of ${reasonText}.`;
  }).join(" ");

  return `${lead} ${detail}`.trim();
}

export async function inferFounderNetworkMatches(args: {
  tenantId: string;
  tenantName: string;
  sourcePortalId: string;
  query: string;
  index: TenantPortfolioIndex;
  feedback?: readonly PortfolioMatchFeedback[] | null;
  settings?: AcceleratorAdminSettings | null;
  limit?: number;
}) {
  const records = dedupeFounderNetworkRecords(args.index, args.sourcePortalId);
  const profiles = records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));
  const sourceProfile = profiles.find((profile) => profile.id === args.sourcePortalId) ?? null;
  const fallbackMatches = buildAcceleratorNetworkDirectoryRuleMatches({
    index: args.index,
    profiles,
    query: args.query,
    sourceProfile,
    settings: args.settings,
    limit: args.limit ?? 6,
  });
  const inference = await inferAcceleratorNetworkDirectoryMatches({
    tenantId: args.tenantId,
    tenantName: args.tenantName,
    profiles,
    query: args.query,
    sourceProfile,
    limit: args.limit ?? 6,
    fallbackMatches,
  });

  return {
    matches: finalizeFounderNetworkMatches({
      sourcePortalId: args.sourcePortalId,
      matches: inference.matches.map((match) => mapDirectoryMatchToFounderNetworkMatch(match)),
      feedback: args.feedback,
      limit: args.limit ?? 6,
    }),
    mode: inference.mode,
    provider: inference.provider,
    model: inference.model,
    auditId: inference.auditId,
  };
}
