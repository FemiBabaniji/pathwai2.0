import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import {
  buildAskAssignMentorAction,
  buildAskDraftIntroAction,
  buildAskRequestLoopActions,
} from "../action-native";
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
  formatDate,
  pluralize,
  readReason,
  truncateQuestion,
} from "./core";

export function buildRecentChangesAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const details = filterByCohort(args.snapshot.founderDetails, args.resolution.context.cohortLabel);
  const recentChanges = details
    .flatMap((detail) => detail.recentChanges.slice(0, 3).map((change) => ({
      detail,
      change,
    })))
    .sort((left, right) => Date.parse(right.change.at ?? "") - Date.parse(left.change.at ?? ""))
    .slice(0, 12);

  if (recentChanges.length > 0) {
    const citations = recentChanges.slice(0, 6).map(({ detail, change }, index) => buildCitation({
      id: `history:${index}:${detail.portalId}`,
      kind: "history",
      title: detail.startupName,
      summary: `${change.title}. ${change.summary}`,
      href: buildFounderHref(args.snapshot, detail.portalId, "activity"),
      portalId: detail.portalId,
    }));

    return {
      questionText: args.resolution.queryText,
      intentId: args.resolution.intentId,
      status: "supported",
      title: truncateQuestion(args.resolution.title),
      scopeSummary: `${pluralize(recentChanges.length, "recent change")}`,
      freshness: buildFreshness({
        generatedAt: args.snapshot.generatedAt,
      }),
      confidence: buildConfidence({
        label: "high",
        score: 0.88,
        rationale: "Recent changes are grounded in the founder-history projection, which tracks field-level change digests over time.",
      }),
      blocks: buildBlocks([
        {
          kind: "paragraph",
          text: `${pluralize(recentChanges.length, "recent founder change")} surfaced in the current scope. These updates come from the founder-history projection and reflect the most recent field-level changes, proposal confirmations, or founder-submitted refreshes.`,
          citationIds: citations.slice(0, 3).map((citation) => citation.id),
        },
      ]),
      executionSteps: [
        { id: "scope", label: "Loaded founder-history projections from the operator snapshot", countLabel: pluralize(details.length, "founder") },
        { id: "rank", label: "Ranked founder recent-change digests by recency", countLabel: `${recentChanges.length} changes` },
      ],
      citations,
      artifacts: [
        buildTableArtifact({
          title: "Recent founder changes",
          meta: pluralize(recentChanges.length, "change"),
          columns: [
            { key: "startup", label: "Startup" },
            { key: "at", label: "When" },
            { key: "title", label: "Change" },
            { key: "summary", label: "Summary" },
          ],
          rows: recentChanges.map(({ detail, change }) => ({
            startup: detail.startupName,
            at: formatDate(change.at),
            title: change.title,
            summary: change.summary,
          })),
        }),
      ],
      actions: recentChanges[0]
        ? [{
            id: "open-latest-founder",
            label: `Open ${recentChanges[0].detail.startupName}`,
            href: buildFounderHref(args.snapshot, recentChanges[0].detail.portalId),
            tone: "primary",
          }, {
            id: "open-workspace",
            label: "Open activity queue",
            href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).dashboard,
            tone: "secondary",
          }]
        : emptyActions(args.snapshot),
      exportData: {
        filename: "recent-portfolio-changes.csv",
        columns: [
          { key: "startup", label: "Startup" },
          { key: "at", label: "When" },
          { key: "title", label: "Change" },
          { key: "summary", label: "Summary" },
        ],
        rows: recentChanges.map(({ detail, change }) => ({
          startup: detail.startupName,
          at: change.at,
          title: change.title,
          summary: change.summary,
        })),
      },
    } satisfies AskAnswerPayload;
  }

  const activity = details
    .flatMap((detail) => detail.latestActivity.slice(0, 3).map((entry) => ({
      detail,
      entry,
    })))
    .sort((left, right) => Date.parse(right.entry.at ?? "") - Date.parse(left.entry.at ?? ""))
    .slice(0, 12);
  const citations = activity.slice(0, 6).map(({ detail, entry }, index) => buildCitation({
    id: `activity:${index}:${detail.portalId}`,
    kind: "activity",
    title: detail.startupName,
    summary: entry.summary,
    href: buildFounderHref(args.snapshot, detail.portalId),
    portalId: detail.portalId,
  }));

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: activity.length === 0 ? "warning" : "supported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: activity.length === 0 ? "No recent changes found" : `${pluralize(activity.length, "activity update")}`,
    freshness: buildFreshness({
      generatedAt: args.snapshot.generatedAt,
    }),
    confidence: buildConfidence({
      label: activity.length === 0 ? "medium" : "high",
      score: activity.length === 0 ? 0.5 : 0.83,
      rationale: "Recent changes are taken from founder activity already normalized into the operator workspace snapshot.",
    }),
    blocks: activity.length > 0 ? buildBlocks([
      {
        kind: "paragraph",
        text: `${pluralize(activity.length, "recent portfolio activity")} surfaced in the current scope. The list below is drawn directly from founder and operator events already normalized into the workspace timeline.`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
    ]) : buildBlocks([
      {
        kind: "paragraph",
        text: "No recent founder or operator activity was available for this scope.",
      },
    ]),
    executionSteps: [
      { id: "scope", label: "Loaded founder activity from the operator snapshot", countLabel: pluralize(details.length, "founder") },
      { id: "sort", label: "Sorted the latest founder activities by recency", countLabel: `${activity.length} updates` },
    ],
    citations,
    artifacts: activity.length > 0 ? [
      buildTableArtifact({
        title: "Recent founder changes",
        meta: pluralize(activity.length, "update"),
        columns: [
          { key: "startup", label: "Startup" },
          { key: "at", label: "When" },
          { key: "source", label: "Source" },
          { key: "summary", label: "Summary" },
        ],
        rows: activity.map(({ detail, entry }) => ({
          startup: detail.startupName,
          at: formatDate(entry.at),
          source: entry.source,
          summary: entry.summary,
        })),
      }),
    ] : [],
    actions: activity[0]
      ? [{
          id: "open-latest-founder",
          label: `Open ${activity[0].detail.startupName}`,
          href: buildFounderHref(args.snapshot, activity[0].detail.portalId),
          tone: "primary",
        }, {
          id: "open-workspace",
          label: "Open activity queue",
          href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).dashboard,
          tone: "secondary",
        }]
      : emptyActions(args.snapshot),
    exportData: {
      filename: "recent-portfolio-changes.csv",
      columns: [
        { key: "startup", label: "Startup" },
        { key: "at", label: "When" },
        { key: "source", label: "Source" },
        { key: "summary", label: "Summary" },
      ],
      rows: activity.map(({ detail, entry }) => ({
        startup: detail.startupName,
        at: entry.at ?? "",
        source: entry.source,
        summary: entry.summary,
      })),
    },
  } satisfies AskAnswerPayload;
}

export function buildFounderSummaryAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const founder = args.resolution.context.founderPortalId
    ? args.snapshot.founderDetails.find((detail) => detail.portalId === args.resolution.context.founderPortalId) ?? null
    : null;
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
  });

  if (!founder) {
    return {
      questionText: args.resolution.queryText,
      intentId: args.resolution.intentId,
      status: "warning",
      title: truncateQuestion(args.resolution.title),
      scopeSummary: "Founder not found",
      freshness,
      confidence: buildConfidence({
        label: "low",
        score: 0.31,
        rationale: "No founder or startup in the current operator snapshot matched the query closely enough.",
      }),
      blocks: buildBlocks([
        {
          kind: "paragraph",
          text: "I could not match that question to a single founder or startup in the current operator snapshot.",
        },
      ]),
      executionSteps: [
        { id: "scope", label: "Matched the query against founder names and startup names", countLabel: "0 matches" },
      ],
      citations: [],
      artifacts: [],
      actions: emptyActions(args.snapshot),
      exportData: null,
    } satisfies AskAnswerPayload;
  }

  const primaryReasons = founder.attentionReasons.slice(0, 3);
  const recentChange = founder.recentChanges[0] ?? null;
  const citations = [
    buildCitation({
      id: `founder:${founder.portalId}`,
      kind: "founder",
      title: founder.startupName,
      summary: founder.headline ?? founder.startupName,
      href: buildFounderHref(args.snapshot, founder.portalId),
      portalId: founder.portalId,
    }),
    ...primaryReasons.map((reason, index) => buildCitation({
      id: `reason:${index}:${founder.portalId}`,
      kind: "activity",
      title: founder.startupName,
      summary: reason.summary,
      href: buildFounderHref(args.snapshot, founder.portalId),
      portalId: founder.portalId,
    })),
    ...(recentChange ? [buildCitation({
      id: `history:${founder.portalId}`,
      kind: "history",
      title: founder.startupName,
      summary: `${recentChange.title}. ${recentChange.summary}`,
      href: buildFounderHref(args.snapshot, founder.portalId, "activity"),
      portalId: founder.portalId,
    })] : []),
  ];
  const topMentorMatch = founder.mentorMatches.find((match) => !match.assigned) ?? null;
  const topPeerMatch = founder.matchEdges[0] ?? null;
  const topPeerFounder = topPeerMatch
    ? args.snapshot.founderDetails.find((detail) => detail.portalId === topPeerMatch.targetPortalId) ?? null
    : null;
  const founderDocumentsHref = buildFounderHref(args.snapshot, founder.portalId, "documents");
  const directRequestActions = buildAskRequestLoopActions({
    targetPortalIds: [founder.portalId],
    questionText: args.resolution.queryText,
    scopeLabel: founder.startupName,
  });
  const actions: AskAction[] = [
    {
      id: "open-founder",
      label: `Open ${founder.startupName} portal`,
      href: buildFounderHref(args.snapshot, founder.portalId),
      tone: "primary",
    },
    ...(topPeerMatch && topPeerFounder ? [buildAskDraftIntroAction({
      sourcePortalId: founder.portalId,
      targetPortalId: topPeerMatch.targetPortalId,
      sourceLabel: founder.startupName,
      targetLabel: topPeerFounder.startupName,
      rationale: topPeerMatch.reasons[0] ?? null,
      questionText: args.resolution.queryText,
    })].filter((action): action is AskAction => Boolean(action)).map((action) => ({
      ...action,
      tone: "secondary" as const,
    })) : []),
    {
      id: "open-founder-documents",
      label: "Open documents",
      href: founderDocumentsHref,
      tone: "secondary",
    },
    ...directRequestActions.map((action) => ({
      ...action,
      tone: "secondary" as const,
    })),
    ...(topMentorMatch ? [buildAskAssignMentorAction({
      portalId: founder.portalId,
      mentorId: topMentorMatch.mentorId,
      mentorName: topMentorMatch.mentorName,
      founderLabel: founder.startupName,
      questionText: args.resolution.queryText,
    })].filter((action): action is AskAction => Boolean(action)).map((action) => ({
      ...action,
      tone: "secondary" as const,
    })) : []),
    ...(topMentorMatch ? [{
      id: "open-mentor-review",
      label: `Review mentor fit: ${topMentorMatch.mentorName}`,
      href: buildFounderHref(args.snapshot, founder.portalId, "mentors"),
      tone: "secondary" as const,
    }] : []),
    ...(readReason(founder, "stale_profile") || readReason(founder, "sparse_profile") ? [{
      id: "draft-founder-nudge",
      label: "Draft refresh campaign",
      href: buildCampaignHref({
        snapshot: args.snapshot,
        purpose: readReason(founder, "stale_profile") ? "stale_profile_nudge" : "context_refresh",
        portalIds: [founder.portalId],
      }),
      tone: "secondary" as const,
    }] : []),
  ];

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: freshness.warning ? "warning" : "supported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: `Founder summary for ${founder.startupName}`,
    freshness,
    confidence: buildConfidence({
      label: "high",
      score: 0.91,
      rationale: "This summary is assembled directly from the founder detail record already computed in the operator workspace snapshot.",
    }),
    blocks: buildBlocks([
      {
        kind: "paragraph",
        text: `${founder.startupName} is currently ${founder.readinessLabel ?? "unscored"} with ${pluralize(primaryReasons.length, "operator attention signal")}. ${primaryReasons[0] ? primaryReasons[0].summary : "No urgent attention reason is currently flagged."}`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: topMentorMatch
          ? `The strongest open mentor fit is ${topMentorMatch.mentorName}, and the strongest peer intro signal is ${topPeerMatch ? "already available in the founder-matching graph" : "not currently surfaced"}.`
          : topPeerMatch
            ? "There is at least one peer intro signal available, but no strong unassigned mentor fit is surfaced right now."
            : "No strong mentor or peer recommendation is currently surfaced for this founder.",
      },
      {
        kind: "paragraph",
        text: recentChange
          ? `Recently changed: ${recentChange.summary} Last founder refresh: ${formatDate(founder.historySummary?.lastFounderRefreshAt)}. Last networking-signal update: ${formatDate(founder.historySummary?.lastNetworkingSignalUpdateAt)}.`
          : `Last founder refresh: ${formatDate(founder.historySummary?.lastFounderRefreshAt)}. Last networking-signal update: ${formatDate(founder.historySummary?.lastNetworkingSignalUpdateAt)}.`,
        citationIds: recentChange ? [`history:${founder.portalId}`] : undefined,
      },
    ]),
    executionSteps: [
      { id: "match", label: "Matched the query to a founder record", countLabel: founder.startupName },
      { id: "summary", label: "Read the founder detail, longitudinal history summary, and current match suggestions", countLabel: pluralize(founder.attentionReasons.length, "attention reason") },
    ],
    citations,
    artifacts: [
      buildMetricArtifact([
        { label: "Readiness", value: founder.readinessLabel ?? String(founder.readinessScore ?? "n/a"), detail: founder.stage ?? "Stage unknown" },
        { label: "Open asks", value: String(founder.record.supportAreas.length), detail: founder.record.supportAreas.join(", ") || "No support areas" },
        { label: "Mentor assignments", value: String(founder.mentorAssignments.length), detail: founder.mentorAssignments.map((item) => item.mentorName).join(", ") || "None yet" },
        { label: "Peer matches", value: String(founder.matchEdges.length), detail: "Current founder-to-founder match edges" },
        { label: "History depth", value: String(founder.historyDepthScore ?? 0), detail: "Longitudinal founder memory score" },
      ]),
      buildTableArtifact({
        title: `${founder.startupName} profile summary`,
        columns: [
          { key: "field", label: "Field" },
          { key: "value", label: "Value" },
        ],
        rows: [
          { field: "Founder", value: founder.founderName ?? "Unknown" },
          { field: "Cohort", value: founder.record.cohort ?? "Unspecified" },
          { field: "Stage", value: founder.stage ?? "Unknown" },
          { field: "Open to", value: founder.record.openTo.join(", ") || "None specified" },
          { field: "Support areas", value: founder.record.supportAreas.join(", ") || "None specified" },
          { field: "Last founder refresh", value: formatDate(founder.historySummary?.lastFounderRefreshAt) },
          { field: "Last networking update", value: formatDate(founder.historySummary?.lastNetworkingSignalUpdateAt) },
        ],
      }),
    ],
    actions,
    exportData: {
      filename: `${founder.portalSlug}-summary.csv`,
      columns: [
        { key: "field", label: "Field" },
        { key: "value", label: "Value" },
      ],
      rows: [
        { field: "Startup", value: founder.startupName },
        { field: "Founder", value: founder.founderName ?? "" },
        { field: "Cohort", value: founder.record.cohort ?? "" },
        { field: "Stage", value: founder.stage ?? "" },
        { field: "Readiness", value: founder.readinessLabel ?? founder.readinessScore ?? "" },
      ],
    },
  } satisfies AskAnswerPayload;
}
