import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { buildAskAssignMentorAction } from "../action-native";
import type {
  AskAction,
  AskAnswerPayload,
  AskIntentResolution,
} from "../types";
import {
  buildBlocks,
  buildCampaignHref,
  buildCitation,
  buildConfidence,
  buildFounderHref,
  buildFreshness,
  buildMetricArtifact,
  buildTableArtifact,
  emptyActions,
  filterByCohort,
  pluralize,
  truncateQuestion,
} from "./core";

export function buildMentorFitAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const details = args.resolution.context.founderPortalId
    ? args.snapshot.founderDetails.filter((detail) => detail.portalId === args.resolution.context.founderPortalId)
    : filterByCohort(args.snapshot.founderDetails, args.resolution.context.cohortLabel);
  const matches = details
    .flatMap((detail) => (
      detail.mentorMatches
        .filter((match) => !match.assigned)
        .slice(0, 2)
        .map((match) => ({
          detail,
          match,
        }))
    ))
    .sort((left, right) => right.match.score - left.match.score || (right.match.confidence ?? 0) - (left.match.confidence ?? 0))
    .slice(0, 6);
  const citations = matches.flatMap(({ detail, match }) => ([
    buildCitation({
      id: `founder:${detail.portalId}`,
      kind: "founder",
      title: detail.startupName,
      summary: detail.headline ?? detail.startupName,
      href: buildFounderHref(args.snapshot, detail.portalId, "mentors"),
      portalId: detail.portalId,
    }),
    buildCitation({
      id: `mentor:${match.mentorId}:${detail.portalId}`,
      kind: "mentor",
      title: match.mentorName,
      summary: match.reasons[0] ?? `${match.mentorName} is a strong fit for ${detail.startupName}.`,
      href: buildFounderHref(args.snapshot, detail.portalId, "mentors"),
      portalId: detail.portalId,
      mentorId: match.mentorId,
    }),
  ]));
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
  });
  const topMatch = matches[0] ?? null;
  const actions: AskAction[] = topMatch
    ? [
      ...([buildAskAssignMentorAction({
        portalId: topMatch.detail.portalId,
        mentorId: topMatch.match.mentorId,
        mentorName: topMatch.match.mentorName,
        founderLabel: topMatch.detail.startupName,
        questionText: args.resolution.queryText,
      })].filter((action): action is AskAction => Boolean(action))),
      {
        id: "review-mentor-fit",
        label: `Review ${topMatch.match.mentorName} for ${topMatch.detail.startupName}`,
        href: buildFounderHref(args.snapshot, topMatch.detail.portalId, "mentors"),
        tone: "secondary",
      },
      {
        id: "open-fleet",
        label: "Open matches",
        href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).fleet,
        tone: "secondary",
      },
    ]
    : emptyActions(args.snapshot);

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: matches.length === 0 ? "warning" : freshness.warning ? "warning" : "supported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: matches.length === 0 ? "No mentor fits found" : `${pluralize(matches.length, "mentor fit")}`,
    freshness,
    confidence: buildConfidence({
      label: matches.length === 0 ? "medium" : "high",
      score: matches.length === 0 ? 0.55 : 0.84,
      rationale: "Mentor fits are grounded in tenant mentor-match edges and existing assignment state from the operator snapshot.",
    }),
    blocks: matches.length > 0 ? buildBlocks([
      {
        kind: "paragraph",
        text: `${pluralize(matches.length, "mentor fit")} are strong enough to review right now. These suggestions already exclude assigned mentors and prefer the highest-scoring unassigned matches.`,
        citationIds: citations.slice(0, 4).map((citation) => citation.id),
      },
    ]) : buildBlocks([
      {
        kind: "paragraph",
        text: "No strong unassigned mentor fits were available for the current scope.",
      },
    ]),
    executionSteps: [
      { id: "scope", label: "Loaded founder details and mentor match edges", countLabel: pluralize(details.length, "founder") },
      { id: "filter", label: "Removed already-assigned mentor matches", countLabel: `${matches.length} suggestions` },
    ],
    citations,
    artifacts: matches.length > 0 ? [
      buildTableArtifact({
        title: "Mentor fit recommendations",
        meta: pluralize(matches.length, "suggestion"),
        columns: [
          { key: "startup", label: "Startup" },
          { key: "mentor", label: "Mentor" },
          { key: "score", label: "Score" },
          { key: "reason", label: "Reason" },
        ],
        rows: matches.map(({ detail, match }) => ({
          startup: detail.startupName,
          mentor: match.mentorName,
          score: String(match.score),
          reason: match.reasons[0] ?? "Strong fit",
        })),
      }),
    ] : [],
    actions,
    exportData: {
      filename: "mentor-fit-recommendations.csv",
      columns: [
        { key: "startup", label: "Startup" },
        { key: "mentor", label: "Mentor" },
        { key: "score", label: "Score" },
        { key: "confidence", label: "Confidence" },
        { key: "reason", label: "Reason" },
      ],
      rows: matches.map(({ detail, match }) => ({
        startup: detail.startupName,
        mentor: match.mentorName,
        score: match.score,
        confidence: Math.round((match.confidence ?? 0) * 100),
        reason: match.reasons[0] ?? "Strong fit",
      })),
    },
  } satisfies AskAnswerPayload;
}

export function buildCampaignTargetAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const preferredPurpose = args.resolution.context.campaignPurpose;
  const segments = args.snapshot.campaignSegments
    .filter((segment) => !preferredPurpose || segment.purpose === preferredPurpose)
    .sort((left, right) => right.targetCount - left.targetCount || left.title.localeCompare(right.title));
  const topSegment = segments[0] ?? null;
  const citations = (topSegment?.previewTargets ?? []).map((target) => {
    const detail = args.snapshot.founderDetails.find((item) => item.portalId === target.portalId);
    return buildCitation({
      id: `founder:${target.portalId}`,
      kind: "founder",
      title: target.startupName,
      summary: target.rationale ?? detail?.headline ?? target.startupName,
      href: buildFounderHref(args.snapshot, target.portalId),
      portalId: target.portalId,
    });
  });
  const actions: AskAction[] = topSegment
    ? [
      {
        id: "open-campaign",
        label: `Open ${topSegment.title}`,
        href: buildCampaignHref({
          snapshot: args.snapshot,
          purpose: topSegment.purpose,
          portalIds: topSegment.targetPortalIds,
        }),
        tone: "primary",
      },
      {
        id: "open-directory",
        label: "Open directory",
        href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).directory,
        tone: "secondary",
      },
    ]
    : emptyActions(args.snapshot);

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: topSegment ? "supported" : "warning",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: topSegment ? `${pluralize(topSegment.targetCount, "target")} in ${topSegment.title}` : "No campaign targets found",
    freshness: buildFreshness({
      generatedAt: args.snapshot.generatedAt,
    }),
    confidence: buildConfidence({
      label: topSegment ? "high" : "medium",
      score: topSegment ? 0.89 : 0.52,
      rationale: "Campaign targets are grounded in the existing founder campaign segmentation logic already used by the accelerator campaign studio.",
    }),
    blocks: topSegment ? buildBlocks([
      {
        kind: "paragraph",
        text: `${topSegment.title} is the strongest existing campaign segment for this request, with ${pluralize(topSegment.targetCount, "founder")} already identified by the operator snapshot.`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: "The safest next step is to open the existing campaign studio with those targets prefilled, review the copy, and send from the audited campaign workflow rather than directly from Ask.",
      },
    ]) : buildBlocks([
      {
        kind: "paragraph",
        text: "No campaign segment matched the current request.",
      },
    ]),
    executionSteps: [
      { id: "scope", label: "Loaded campaign segments from the operator snapshot", countLabel: pluralize(args.snapshot.campaignSegments.length, "segment") },
      { id: "filter", label: preferredPurpose ? `Filtered to ${preferredPurpose}` : "Ranked available segments by target count", countLabel: `${segments.length} candidates` },
    ],
    citations,
    artifacts: topSegment ? [
      buildMetricArtifact([
        { label: "Target count", value: String(topSegment.targetCount), detail: topSegment.title },
        { label: "Segment purpose", value: topSegment.purpose, detail: topSegment.audience },
        { label: "Preview founders", value: String(topSegment.previewTargets.length), detail: "Visible in Ask preview" },
      ]),
      buildTableArtifact({
        title: topSegment.title,
        meta: pluralize(topSegment.targetCount, "target"),
        columns: [
          { key: "startup", label: "Startup" },
          { key: "founder", label: "Founder" },
          { key: "rationale", label: "Rationale" },
        ],
        rows: topSegment.previewTargets.map((target) => ({
          startup: target.startupName,
          founder: target.founderName ?? "",
          rationale: target.rationale ?? "Included in segment",
        })),
      }),
    ] : [],
    actions,
    exportData: topSegment ? {
      filename: `${topSegment.purpose}-campaign-targets.csv`,
      columns: [
        { key: "startupName", label: "Startup" },
        { key: "founderName", label: "Founder" },
        { key: "portalSlug", label: "Portal slug" },
        { key: "rationale", label: "Rationale" },
      ],
      rows: topSegment.previewTargets.map((target) => ({
        startupName: target.startupName,
        founderName: target.founderName ?? "",
        portalSlug: target.portalSlug,
        rationale: target.rationale ?? "",
      })),
    } : null,
  } satisfies AskAnswerPayload;
}
