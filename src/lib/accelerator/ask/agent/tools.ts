import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { searchAskRetrievalIndex } from "../retrieval";
import type {
  AskFallbackEvidenceRef,
  AskIntentResolution,
  AskRetrievalDoc,
} from "../types";
import type { AskAgentToolRequest, AskAgentToolResult } from "./types";
import {
  mapEvidenceKindsToDocKinds,
  readKinds,
  readLimit,
  readString,
  readStringArray,
  searchLabel,
} from "./tools-helpers";

const MAX_SEARCH_RESULTS = 6;
const MAX_DIRECT_LOAD_RESULTS = 6;

function buildSearchSnapshotResult(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  query: string;
  kinds?: readonly AskFallbackEvidenceRef["kind"][];
  portalIds?: readonly string[];
  mentorIds?: readonly string[];
  limit?: number;
}): AskAgentToolResult {
  const search = searchAskRetrievalIndex({
    snapshot: args.snapshot,
    resolution: args.resolution,
    queryText: args.query,
    kinds: mapEvidenceKindsToDocKinds(args.kinds ?? []),
    portalIds: args.portalIds,
    mentorIds: args.mentorIds,
    limit: args.limit,
  });

  return {
    tool: "search_snapshot",
    label: searchLabel(search.diagnostics.questionClass),
    detail: args.query,
    refs: search.refs.slice(0, args.limit ?? MAX_SEARCH_RESULTS),
    retrievalQuery: search.query,
    retrievalDiagnostics: search.diagnostics,
    entityCandidates: search.bundle.entityCandidates,
    relationshipCandidates: search.bundle.relationshipCandidates,
  };
}

function buildFounderLoadResult(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  portalId: string;
}): AskAgentToolResult {
  const founder = args.snapshot.founderDetails.find((detail) => detail.portalId === args.portalId) ?? null;
  const search = searchAskRetrievalIndex({
    snapshot: args.snapshot,
    resolution: args.resolution,
    queryText: founder?.startupName ?? args.resolution.queryText,
    portalIds: args.portalId ? [args.portalId] : [],
    limit: MAX_DIRECT_LOAD_RESULTS,
  });

  return {
    tool: "load_founder",
    label: founder ? `Loaded founder context for ${founder.startupName}` : "Loaded founder context",
    detail: args.portalId,
    refs: search.refs.slice(0, MAX_DIRECT_LOAD_RESULTS),
    retrievalQuery: search.query,
    retrievalDiagnostics: search.diagnostics,
    entityCandidates: search.bundle.entityCandidates,
    relationshipCandidates: search.bundle.relationshipCandidates,
  };
}

function buildMentorLoadResult(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  mentorId: string;
}): AskAgentToolResult {
  const mentor = args.snapshot.mentors.find((entry) => entry.mentorId === args.mentorId) ?? null;
  const search = searchAskRetrievalIndex({
    snapshot: args.snapshot,
    resolution: args.resolution,
    queryText: mentor?.mentorName ?? args.resolution.queryText,
    mentorIds: args.mentorId ? [args.mentorId] : [],
    limit: MAX_DIRECT_LOAD_RESULTS,
  });

  return {
    tool: "load_mentor",
    label: mentor ? `Loaded mentor context for ${mentor.mentorName}` : "Loaded mentor context",
    detail: args.mentorId,
    refs: search.refs.slice(0, MAX_DIRECT_LOAD_RESULTS),
    retrievalQuery: search.query,
    retrievalDiagnostics: search.diagnostics,
    entityCandidates: search.bundle.entityCandidates,
    relationshipCandidates: search.bundle.relationshipCandidates,
  };
}

function buildDocIdLoadResult(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
  tool: "load_activity" | "load_insights" | "load_recommendations" | "load_campaign_segments";
  refIds: readonly string[];
  kinds: readonly AskRetrievalDoc["kind"][];
  label: string;
}): AskAgentToolResult {
  const search = searchAskRetrievalIndex({
    snapshot: args.snapshot,
    resolution: args.resolution,
    docIds: args.refIds,
    kinds: args.kinds,
    limit: MAX_DIRECT_LOAD_RESULTS,
  });

  return {
    tool: args.tool,
    label: args.label,
    detail: args.refIds.join(", "),
    refs: search.refs.slice(0, MAX_DIRECT_LOAD_RESULTS),
    retrievalQuery: search.query,
    retrievalDiagnostics: search.diagnostics,
    entityCandidates: search.bundle.entityCandidates,
    relationshipCandidates: search.bundle.relationshipCandidates,
  };
}

export function buildAskAgentToolContext(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const preview = searchAskRetrievalIndex({
    snapshot: args.snapshot,
    resolution: args.resolution,
    limit: MAX_SEARCH_RESULTS,
  });

  return {
    evidence: {
      tenantSummary: `${args.snapshot.tenantName} operator snapshot with ${args.snapshot.founderDetails.length} founders and ${args.snapshot.mentors.length} mentors.`,
      freshnessLabel: args.snapshot.generatedAt ? "Snapshot loaded" : "Freshness unknown",
      freshnessWarning: null,
      supportedActions: [
        "Open founder detail",
        "Open mentor review context",
        "Open directory filtered to the query",
        "Open operator workspace",
        "Export from the thread",
      ],
      refs: preview.refs,
    },
    preview,
    execute(request: AskAgentToolRequest): AskAgentToolResult {
      switch (request.tool) {
        case "search_snapshot":
          return buildSearchSnapshotResult({
            snapshot: args.snapshot,
            resolution: args.resolution,
            query: readString(request.args.query) ?? args.resolution.queryText,
            kinds: readKinds(request.args.kinds),
            portalIds: readStringArray(request.args.portalIds),
            mentorIds: readStringArray(request.args.mentorIds),
            limit: readLimit(request.args.limit, MAX_SEARCH_RESULTS),
          });
        case "load_founder":
          return buildFounderLoadResult({
            snapshot: args.snapshot,
            resolution: args.resolution,
            portalId: readString(request.args.portalId) ?? args.resolution.context.founderPortalId ?? "",
          });
        case "load_mentor":
          return buildMentorLoadResult({
            snapshot: args.snapshot,
            resolution: args.resolution,
            mentorId: readString(request.args.mentorId) ?? "",
          });
        case "load_activity":
          return buildDocIdLoadResult({
            snapshot: args.snapshot,
            resolution: args.resolution,
            tool: "load_activity",
            refIds: readStringArray(request.args.refIds),
            kinds: ["founder_activity"],
            label: "Loaded activity evidence",
          });
        case "load_insights":
          return buildDocIdLoadResult({
            snapshot: args.snapshot,
            resolution: args.resolution,
            tool: "load_insights",
            refIds: readStringArray(request.args.refIds),
            kinds: ["founder_insight", "cohort_theme"],
            label: "Loaded insight evidence",
          });
        case "load_recommendations":
          return buildDocIdLoadResult({
            snapshot: args.snapshot,
            resolution: args.resolution,
            tool: "load_recommendations",
            refIds: readStringArray(request.args.refIds),
            kinds: ["founder_recommendation"],
            label: "Loaded recommendation evidence",
          });
        case "load_campaign_segments":
          return buildDocIdLoadResult({
            snapshot: args.snapshot,
            resolution: args.resolution,
            tool: "load_campaign_segments",
            refIds: readStringArray(request.args.refIds),
            kinds: ["campaign_segment"],
            label: "Loaded campaign-segment evidence",
          });
      }
    },
  };
}
