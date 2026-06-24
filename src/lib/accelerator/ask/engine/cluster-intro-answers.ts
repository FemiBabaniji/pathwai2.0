import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import {
  buildAskDraftIntroAction,
  buildAskRequestLoopActions,
} from "../action-native";
import type {
  AskAction,
  AskAnswerPayload,
  AskArtifact,
  AskCitationRef,
  AskIntentResolution,
} from "../types";
import {
  buildBarArtifact,
  buildBlocks,
  buildCampaignHref,
  buildCitation,
  buildConfidence,
  buildDirectoryHref,
  buildFounderHref,
  buildFreshness,
  buildMetricArtifact,
  buildTableArtifact,
  emptyActions,
  pluralize,
  truncateQuestion,
} from "./core";

export function buildClusterAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const filteredInsights = args.snapshot.insights.filter((insight) => (
    insight.capability === "cohort_gap_analysis"
    && (
      !args.resolution.context.cohortLabel
      || insight.relatedPortalIds.some((portalId) => (
        args.snapshot.founderDetails.find((detail) => (
          detail.portalId === portalId
          && detail.record.cohort?.toLowerCase().includes(args.resolution.context.cohortLabel!.toLowerCase())
        ))
      ))
    )
  ));
  const needClusters = filteredInsights.filter((insight) => insight.title.startsWith("Common need cluster:"));
  const expertiseClusters = filteredInsights.filter((insight) => insight.title.startsWith("Expertise cluster:"));
  const citations = filteredInsights.slice(0, 6).map((insight, index) => buildCitation({
    id: `insight:${index}`,
    kind: "insight",
    title: insight.title,
    summary: insight.summary,
  }));
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
  });

  const blocks = filteredInsights.length > 0
    ? buildBlocks([
      {
        kind: "paragraph",
        text: needClusters[0]
          ? `${needClusters[0].summary} ${expertiseClusters[0] ? `On the supply side, ${expertiseClusters[0].summary.toLowerCase()}` : ""}`.trim()
          : filteredInsights[0].summary,
        citationIds: citations.slice(0, 2).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: "These clusters are better handled as cohort-level operator interventions than one-off founder follow-ups, because multiple founders are surfacing the same pattern at once.",
        citationIds: citations.slice(2, 4).map((citation) => citation.id),
      },
    ])
    : buildBlocks([
      {
        kind: "paragraph",
        text: "No cohort cluster insights are currently available for that scope.",
      },
    ]);

  const chartRows = needClusters.map((insight) => ({
    label: insight.title.replace("Common need cluster:", "").trim(),
    value: insight.relatedPortalIds.length,
  }));
  const expertiseRows = expertiseClusters.map((insight) => ({
    label: insight.title.replace("Expertise cluster:", "").trim(),
    value: insight.relatedPortalIds.length,
  }));
  const artifacts: AskArtifact[] = filteredInsights.length > 0
    ? [
      buildMetricArtifact([
        { label: "Need clusters", value: String(needClusters.length), detail: "Shared asks surfacing now" },
        { label: "Expertise clusters", value: String(expertiseClusters.length), detail: "Reusable founder strengths" },
        { label: "Founders covered", value: String(new Set(filteredInsights.flatMap((insight) => insight.relatedPortalIds)).size), detail: "Unique related founders" },
      ]),
      ...(chartRows.length > 0 ? [buildBarArtifact({
        title: "Need clusters",
        meta: pluralize(chartRows.length, "cluster"),
        rows: chartRows,
      })] : []),
      ...(expertiseRows.length > 0 ? [buildBarArtifact({
        title: "Expertise clusters",
        meta: pluralize(expertiseRows.length, "cluster"),
        rows: expertiseRows,
      })] : []),
    ]
    : [];

  const topNeedPortals = needClusters[0]?.relatedPortalIds ?? [];
  const actions: AskAction[] = topNeedPortals.length > 0
    ? [
      ...(() => {
        const directRequestActions = buildAskRequestLoopActions({
          targetPortalIds: topNeedPortals,
          questionText: args.resolution.queryText,
          scopeLabel: pluralize(topNeedPortals.length, "founder"),
        });
        if (directRequestActions.length > 0) {
          return directRequestActions;
        }

        return [{
          id: "campaign-cluster",
          label: `Draft context refresh for ${topNeedPortals.length}`,
          href: buildCampaignHref({
            snapshot: args.snapshot,
            purpose: "context_refresh",
            portalIds: topNeedPortals,
          }),
          tone: "primary" as const,
        }] satisfies AskAction[];
      })(),
      {
        id: "open-directory-cluster",
        label: "Open directory",
        href: buildDirectoryHref(args.snapshot, chartRows[0]?.label ?? "cohort need cluster"),
        tone: "secondary",
      },
    ]
    : emptyActions(args.snapshot);

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: filteredInsights.length === 0 ? "warning" : freshness.warning ? "warning" : "supported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: filteredInsights.length === 0 ? "No cohort clusters found" : `${pluralize(filteredInsights.length, "cluster insight")}`,
    freshness,
    confidence: buildConfidence({
      label: filteredInsights.length === 0 ? "medium" : "high",
      score: filteredInsights.length === 0 ? 0.58 : 0.88,
      rationale: "Cluster insights come from the deterministic cohort-gap analysis already generated for the operator workspace.",
    }),
    blocks,
    executionSteps: [
      { id: "scope", label: "Loaded cohort-gap insights from the operator snapshot", countLabel: pluralize(args.snapshot.insights.length, "insight") },
      { id: "filter", label: "Filtered to need and expertise clusters", countLabel: `${filteredInsights.length} matches` },
    ],
    citations,
    artifacts,
    actions,
    exportData: {
      filename: "cohort-clusters.csv",
      columns: [
        { key: "title", label: "Insight" },
        { key: "priority", label: "Priority" },
        { key: "founderCount", label: "Founder count" },
        { key: "summary", label: "Summary" },
      ],
      rows: filteredInsights.map((insight) => ({
        title: insight.title,
        priority: insight.priority,
        founderCount: insight.relatedPortalIds.length,
        summary: insight.summary,
      })),
    },
  } satisfies AskAnswerPayload;
}

export function buildFounderIntroAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const recommendations = args.snapshot.recommendations
    .filter((recommendation) => recommendation.capability === "founder_matching" && recommendation.relatedPortalIds.length >= 2)
    .filter((recommendation) => (
      !args.resolution.context.cohortLabel
      || recommendation.relatedPortalIds.some((portalId) => (
        args.snapshot.founderDetails.find((detail) => (
          detail.portalId === portalId
          && detail.record.cohort?.toLowerCase().includes(args.resolution.context.cohortLabel!.toLowerCase())
        ))
      ))
    ))
    .slice(0, 6);
  const citations: AskCitationRef[] = [];
  const rows = recommendations.map((recommendation, index) => {
    const founders = recommendation.relatedPortalIds
      .map((portalId) => args.snapshot.founderDetails.find((detail) => detail.portalId === portalId) ?? null)
      .filter((detail): detail is OperatorWorkspaceFounderDetail => Boolean(detail));
    for (const founder of founders) {
      if (citations.some((citation) => citation.portalId === founder.portalId)) continue;
      citations.push(buildCitation({
        id: `founder:${founder.portalId}`,
        kind: "founder",
        title: founder.startupName,
        summary: founder.headline ?? founder.startupName,
        href: buildFounderHref(args.snapshot, founder.portalId),
        portalId: founder.portalId,
      }));
    }
    citations.push(buildCitation({
      id: `recommendation:${index}`,
      kind: "recommendation",
      title: recommendation.action,
      summary: recommendation.rationale,
    }));

    return {
      pair: founders.map((founder) => founder.startupName).join(" + "),
      rationale: recommendation.rationale,
      confidence: `${Math.round((recommendation.confidence ?? 0) * 100)}%`,
      firstPortalId: founders[0]?.portalId ?? null,
      firstStartupName: founders[0]?.startupName ?? null,
      secondPortalId: founders[1]?.portalId ?? null,
      secondStartupName: founders[1]?.startupName ?? null,
    };
  });
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
  });
  const blocks = rows.length > 0
    ? buildBlocks([
      {
        kind: "paragraph",
        text: `${pluralize(rows.length, "founder intro opportunity")} currently stand out in the operator snapshot. The strongest pairs already have deterministic matching rationales, so these are better than ad-hoc network guesses.`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: rows[0] ? `The top pair right now is ${rows[0].pair}. ${rows[0].rationale}` : "",
        citationIds: citations.filter((citation) => citation.kind === "recommendation").slice(0, 2).map((citation) => citation.id),
      },
    ])
    : buildBlocks([
      {
        kind: "paragraph",
        text: "No founder intro opportunities cleared the current matching threshold.",
      },
    ]);
  const topRow = rows[0] ?? null;
  const actions: AskAction[] = topRow?.firstPortalId
    ? [
      ...(topRow.secondPortalId ? [buildAskDraftIntroAction({
        sourcePortalId: topRow.firstPortalId,
        targetPortalId: topRow.secondPortalId,
        sourceLabel: topRow.firstStartupName,
        targetLabel: topRow.secondStartupName,
        rationale: topRow.rationale,
        questionText: args.resolution.queryText,
      })].filter((action): action is AskAction => Boolean(action)) : []),
      {
        id: "open-top-intro-first",
        label: `Open ${topRow.firstStartupName ?? "first founder"} portal`,
        href: buildFounderHref(args.snapshot, topRow.firstPortalId),
        tone: topRow.secondPortalId ? "secondary" : "primary",
      },
      ...(topRow.secondPortalId ? [{
        id: "open-top-intro-second",
        label: `Open ${topRow.secondStartupName ?? "matched founder"} portal`,
        href: buildFounderHref(args.snapshot, topRow.secondPortalId),
        tone: "secondary" as const,
      }] : []),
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
    status: rows.length === 0 ? "warning" : freshness.warning ? "warning" : "supported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: rows.length === 0 ? "No intro pairs found" : `${pluralize(rows.length, "intro pair")}`,
    freshness,
    confidence: buildConfidence({
      label: rows.length === 0 ? "medium" : "high",
      score: rows.length === 0 ? 0.57 : 0.85,
      rationale: "The answer is grounded in deterministic founder-matching recommendations, not free-form AI synthesis.",
    }),
    blocks,
    executionSteps: [
      { id: "scope", label: "Loaded founder-matching recommendations from the operator snapshot", countLabel: pluralize(args.snapshot.recommendations.length, "recommendation") },
      { id: "filter", label: "Filtered to founder intro opportunities", countLabel: `${rows.length} matches` },
    ],
    citations,
    artifacts: rows.length > 0 ? [
      buildTableArtifact({
        title: "Top founder intro opportunities",
        meta: pluralize(rows.length, "pair"),
        columns: [
          { key: "pair", label: "Pair" },
          { key: "confidence", label: "Confidence" },
          { key: "rationale", label: "Rationale" },
        ],
        rows: rows.map((row) => ({
          pair: row.pair,
          confidence: row.confidence,
          rationale: row.rationale,
        })),
      }),
    ] : [],
    actions,
    exportData: {
      filename: "founder-intro-opportunities.csv",
      columns: [
        { key: "pair", label: "Pair" },
        { key: "confidence", label: "Confidence" },
        { key: "rationale", label: "Rationale" },
      ],
      rows: rows.map((row) => ({
        pair: row.pair,
        confidence: row.confidence,
        rationale: row.rationale,
      })),
    },
  } satisfies AskAnswerPayload;
}
