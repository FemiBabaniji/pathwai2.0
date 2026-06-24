import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { buildAskRequestLoopActions } from "../action-native";
import type { AskAction, AskAnswerPayload, AskIntentResolution } from "../types";
import {
  buildBarArtifact,
  buildBlocks,
  buildCampaignHref,
  buildCitation,
  buildConfidence,
  buildDirectoryHref,
  buildFounderHref,
  buildFreshness,
  buildInitials,
  buildMetricArtifact,
  buildRecordListArtifact,
  buildScopedFounderSet,
  countByLabel,
  emptyActions,
  hasFundraisingContext,
  hasFundraisingSupport,
  hasPitchSupport,
  isInvestorOpen,
  normalizeLabel,
  pluralize,
  readSupportReason,
  readTopIndustry,
  truncateQuestion,
} from "./core";

export function buildFundraisingMomentumAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const scopedSet = buildScopedFounderSet(args.snapshot.founderDetails, args.resolution.context.cohortLabel);
  const founders = scopedSet.founders;
  const cohortFallback = args.resolution.context.cohortLabel && !scopedSet.matchedCohort
    ? `No exact cohort label matched "${args.resolution.context.cohortLabel}", so this answer uses the current founder snapshot instead.`
    : null;
  const signals = founders
    .map((detail) => {
      const investorOpen = isInvestorOpen(detail);
      const fundraisingSupport = hasFundraisingSupport(detail);
      const pitchSupport = hasPitchSupport(detail);
      const fundraisingContext = hasFundraisingContext(detail);
      const signalCount = Number(investorOpen) + Number(fundraisingSupport) + Number(pitchSupport) + Number(fundraisingContext);
      return {
        detail,
        fundraisingContext,
        fundraisingSupport,
        investorOpen,
        pitchSupport,
        signalCount,
      };
    })
    .filter((item) => item.signalCount > 0)
    .sort((left, right) => (
      right.signalCount - left.signalCount
      || Number(right.investorOpen) - Number(left.investorOpen)
      || Number(right.fundraisingSupport) - Number(left.fundraisingSupport)
      || left.detail.startupName.localeCompare(right.detail.startupName)
    ));
  const active = signals.filter((item) => item.investorOpen && (item.fundraisingSupport || item.pitchSupport || item.fundraisingContext));
  const preparing = signals.filter((item) => !active.includes(item) && (item.fundraisingSupport || item.pitchSupport || item.investorOpen));
  const investorOpenCount = signals.filter((item) => item.investorOpen).length;
  const fundraisingAskCount = signals.filter((item) => item.fundraisingSupport || item.pitchSupport).length;
  const stageCounts = countByLabel(signals.map((item) => normalizeLabel(item.detail.stage)));
  const industryCounts = countByLabel(signals.map((item) => readTopIndustry(item.detail)));
  const topStage = stageCounts[0] ?? null;
  const topIndustry = industryCounts[0] ?? null;
  const relatedInsight = args.snapshot.insights.find((insight) => (
    insight.title === "Common need cluster: Financial Planning/Fundraising"
    || insight.title === "Common need cluster: Pitching/Storytelling"
  )) ?? null;
  const focusRows = signals.slice(0, 6);
  const citations = [
    ...(relatedInsight ? [buildCitation({
      id: "insight:fundraising-momentum",
      kind: "insight",
      title: relatedInsight.title,
      summary: relatedInsight.summary,
    })] : []),
    ...focusRows.map(({ detail }) => buildCitation({
      id: `founder:${detail.portalId}`,
      kind: "founder",
      title: detail.startupName,
      summary: readSupportReason(detail),
      href: buildFounderHref(args.snapshot, detail.portalId),
      portalId: detail.portalId,
    })),
  ];
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
    records: founders.map((detail) => ({ lastActivityAt: detail.record.lastActivityAt })),
  });

  if (signals.length === 0) {
    return {
      questionText: args.resolution.queryText,
      intentId: args.resolution.intentId,
      status: "warning",
      title: truncateQuestion(args.resolution.title),
      scopeSummary: `Across ${pluralize(founders.length, "founder")}`,
      freshness,
      confidence: buildConfidence({
        label: "low",
        score: 0.32,
        rationale: "No investor-open, fundraising-support, or pitch-storytelling signals were available in the current founder snapshot.",
      }),
      blocks: buildBlocks([
        {
          kind: "paragraph",
          text: "No clear fundraising momentum signals were present in the current founder snapshot.",
        },
        ...(cohortFallback ? [{
          kind: "paragraph" as const,
          text: cohortFallback,
        }] : []),
      ]),
      executionSteps: [
        { id: "scope", label: "Loaded founders in scope from the operator snapshot", countLabel: pluralize(founders.length, "founder") },
        { id: "filter", label: "Checked investor-open, fundraising-support, and storytelling signals", countLabel: "0 founders" },
        { id: "rank", label: "Confirmed that no fundraising signals crossed the current threshold", countLabel: "0 founders" },
      ],
      citations: [],
      artifacts: [
        buildMetricArtifact([
          { label: "Investor-open", value: "0", detail: "No visible fundraise signal", tone: "success" },
          { label: "Fundraising asks", value: "0", detail: "No active help themes" },
          { label: "Pitch/story", value: "0", detail: "No storytelling asks" },
          { label: "Scoped founders", value: String(founders.length), detail: "Current snapshot" },
        ]),
      ],
      actions: emptyActions(args.snapshot),
      exportData: {
        filename: "fundraising-momentum.csv",
        columns: [
          { key: "startupName", label: "Startup" },
          { key: "stage", label: "Stage" },
          { key: "cohort", label: "Cohort" },
        ],
        rows: [],
      },
    } satisfies AskAnswerPayload;
  }

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: freshness.warning ? "warning" : "supported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: `Across ${pluralize(founders.length, "founder")}`,
    freshness,
    confidence: buildConfidence({
      label: "medium",
      score: 0.72,
      rationale: "The answer is grounded in investor-open selections, fundraising support areas, storytelling asks, and normalized funding context already present in the founder snapshot.",
    }),
    blocks: buildBlocks([
      {
        kind: "paragraph",
        text: `${pluralize(investorOpenCount, "founder")} are currently signaling investor openness in the scoped founder snapshot, and ${pluralize(fundraisingAskCount, "record")} also surface explicit fundraising or storytelling asks.`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: `${topStage ? `${topStage.label} is the dominant stage for visible fundraising signals.` : "Fundraising signals are spread across stages."} ${topIndustry ? `${topIndustry.label} is the strongest sector concentration in the current result set.` : ""} ${relatedInsight?.summary ?? ""} ${cohortFallback ?? ""}`.trim(),
        citationIds: citations.slice(3, 5).map((citation) => citation.id),
      },
    ]),
    executionSteps: [
      { id: "scope", label: "Loaded founders in scope from the operator snapshot", countLabel: pluralize(founders.length, "founder") },
      { id: "filter", label: "Checked investor-open, fundraising-support, and storytelling signals", countLabel: `${signals.length} founders` },
      { id: "group", label: "Grouped fundraising signals by stage and sector", countLabel: `${stageCounts.length} stages` },
      { id: "rank", label: "Ranked the strongest fundraising follow-up targets", countLabel: `${focusRows.length} founders` },
    ],
    citations,
    artifacts: [
      buildMetricArtifact([
        { label: "Investor-open", value: String(investorOpenCount), detail: "Open to investor intros" },
        { label: "Fundraising asks", value: String(fundraisingAskCount), detail: "Fundraising or storytelling support" },
        { label: "Active signals", value: String(active.length), detail: "Investor-open plus active asks", tone: active.length > 0 ? "warning" : "default" },
        { label: "Preparing", value: String(preparing.length), detail: "Signals without a full raise posture" },
      ]),
      buildBarArtifact({
        title: "Fundraising signals by stage",
        meta: `${signals.length} founders`,
        rows: stageCounts.slice(0, 4).map((entry, index) => ({
          label: entry.label,
          value: entry.value,
          tone: index === 0 ? "warning" : "default",
        })),
      }),
      buildRecordListArtifact({
        title: "Founders with fundraising signals",
        meta: `${focusRows.length} records`,
        rows: focusRows.map(({ detail, investorOpen, fundraisingSupport, pitchSupport }) => ({
          initials: buildInitials(detail.founderName ?? detail.startupName),
          name: detail.founderName ?? detail.startupName,
          sub: `${detail.startupName} · ${normalizeLabel(detail.stage)}`,
          reason: detail.record.rawDataPack?.startup.externalFunding
            ?? readSupportReason(detail),
          tag: investorOpen && fundraisingSupport
            ? "Raising"
            : pitchSupport
              ? "Preparing"
              : "Investor-open",
          tone: "warning",
          href: buildFounderHref(args.snapshot, detail.portalId),
        })),
        footerLabel: `Showing ${focusRows.length} of ${signals.length}`,
        footerHref: buildDirectoryHref(args.snapshot, args.resolution.queryText),
      }),
    ],
    actions: [
      {
        id: "open-directory-fundraising",
        label: "Open directory for this query",
        href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
        tone: "primary",
      },
      ...(() => {
        const targetPortalIds = focusRows.map(({ detail }) => detail.portalId);
        const directRequestActions = buildAskRequestLoopActions({
          targetPortalIds,
          questionText: args.resolution.queryText,
          scopeLabel: pluralize(targetPortalIds.length, "founder"),
        }).map((action) => ({
          ...action,
          tone: "secondary" as const,
        }));
        if (directRequestActions.length > 0) {
          return directRequestActions;
        }

        return [{
          id: "campaign-fundraising",
          label: `Draft campaign to ${focusRows.length} founders`,
          href: buildCampaignHref({
            snapshot: args.snapshot,
            purpose: "context_refresh",
            portalIds: targetPortalIds,
          }),
          tone: "secondary" as const,
        }] satisfies AskAction[];
      })(),
      {
        id: "open-operator-workspace",
        label: "Open operator workspace",
        href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).dashboard,
        tone: "secondary",
      },
    ],
    exportData: {
      filename: "fundraising-momentum.csv",
      columns: [
        { key: "startupName", label: "Startup" },
        { key: "founderName", label: "Founder" },
        { key: "stage", label: "Stage" },
        { key: "cohort", label: "Cohort" },
        { key: "externalFunding", label: "Funding context" },
      ],
      rows: signals.map(({ detail }) => ({
        startupName: detail.startupName,
        founderName: detail.founderName ?? "",
        stage: detail.stage ?? "",
        cohort: detail.record.cohort ?? "",
        externalFunding: detail.record.rawDataPack?.startup.externalFunding ?? "",
      })),
    },
  } satisfies AskAnswerPayload;
}

export function buildMentorDemandAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const scopedSet = buildScopedFounderSet(args.snapshot.founderDetails, args.resolution.context.cohortLabel);
  const founders = scopedSet.founders;
  const supportCounts = countByLabel(founders.flatMap((detail) => detail.record.supportAreas));
  const topThemes = supportCounts.slice(0, 6).map((entry) => {
    const matchedFounders = founders.filter((detail) => detail.record.supportAreas.includes(entry.label));
    return {
      founders: matchedFounders,
      label: entry.label,
      value: entry.value,
    };
  });
  const uniqueFounderCount = new Set(topThemes.flatMap((theme) => theme.founders.map((detail) => detail.portalId))).size;
  const mentorSupply = args.snapshot.mentors.length;
  const largestGap = topThemes[0] ?? null;
  const relatedInsights = args.snapshot.insights.filter((insight) => insight.title.startsWith("Common need cluster:")).slice(0, 3);
  const citations = [
    ...relatedInsights.map((insight, index) => buildCitation({
      id: `insight:mentor-demand:${index}`,
      kind: "insight",
      title: insight.title,
      summary: insight.summary,
    })),
    ...topThemes.flatMap((theme) => theme.founders.slice(0, 2).map((detail) => buildCitation({
      id: `founder:${detail.portalId}:${theme.label}`,
      kind: "founder",
      title: detail.startupName,
      summary: readSupportReason(detail),
      href: buildFounderHref(args.snapshot, detail.portalId),
      portalId: detail.portalId,
    }))),
  ];
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
    records: founders.map((detail) => ({ lastActivityAt: detail.record.lastActivityAt })),
  });
  const cohortFallback = args.resolution.context.cohortLabel && !scopedSet.matchedCohort
    ? `No exact cohort label matched "${args.resolution.context.cohortLabel}", so this answer uses the current founder snapshot instead.`
    : null;

  if (topThemes.length === 0) {
    return {
      questionText: args.resolution.queryText,
      intentId: args.resolution.intentId,
      status: "warning",
      title: truncateQuestion(args.resolution.title),
      scopeSummary: `Across ${pluralize(founders.length, "founder")}`,
      freshness,
      confidence: buildConfidence({
        label: "low",
        score: 0.29,
        rationale: "No support-area demand signals were available to proxy mentor demand in the current founder snapshot.",
      }),
      blocks: buildBlocks([
        {
          kind: "paragraph",
          text: "No mentor-demand signals were available in the current founder snapshot.",
        },
        ...(cohortFallback ? [{
          kind: "paragraph" as const,
          text: cohortFallback,
        }] : []),
      ]),
      executionSteps: [
        { id: "scope", label: "Loaded founders in scope from the operator snapshot", countLabel: pluralize(founders.length, "founder") },
        { id: "filter", label: "Checked support-area demand as a mentor-request proxy", countLabel: "0 topics" },
      ],
      citations: [],
      artifacts: [
        buildMetricArtifact([
          { label: "Requested topics", value: "0", detail: "No mentor-demand themes" },
          { label: "Founders asking", value: "0", detail: "No scoped demand" },
          { label: "Mentors tracked", value: String(mentorSupply), detail: "Current mentor registry" },
          { label: "Largest gap", value: "None", detail: "No current demand" },
        ]),
      ],
      actions: emptyActions(args.snapshot),
      exportData: {
        filename: "mentor-demand.csv",
        columns: [
          { key: "topic", label: "Topic" },
          { key: "founderCount", label: "Founder count" },
        ],
        rows: [],
      },
    } satisfies AskAnswerPayload;
  }

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: mentorSupply === 0 || freshness.warning ? "warning" : "supported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: `Across ${pluralize(founders.length, "founder")}`,
    freshness,
    confidence: buildConfidence({
      label: mentorSupply === 0 ? "medium" : "high",
      score: mentorSupply === 0 ? 0.66 : 0.82,
      rationale: mentorSupply === 0
        ? "Demand is grounded in founder support-area requests, but the current tenant snapshot does not yet expose any normalized mentors to measure supply against."
        : "The answer is grounded in founder support-area demand and the normalized mentor registry already present in the operator snapshot.",
    }),
    blocks: buildBlocks([
      {
        kind: "paragraph",
        text: `${pluralize(uniqueFounderCount, "founder")} are currently asking for support across ${pluralize(topThemes.length, "mentor-relevant topic")} in the scoped founder snapshot.`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: mentorSupply === 0
          ? `${largestGap ? `${largestGap.label} is the largest unmet theme right now with ${largestGap.value} founders asking for it.` : "No single mentor-demand theme dominates the current snapshot."} No mentors are normalized in this workspace yet, so every demand theme is effectively an unmet gap. ${cohortFallback ?? ""}`.trim()
          : `${largestGap ? `${largestGap.label} is the largest mentor-demand theme right now with ${largestGap.value} founders asking for it.` : "No single mentor-demand theme dominates the current snapshot."} ${cohortFallback ?? ""}`.trim(),
        citationIds: citations.slice(3, 5).map((citation) => citation.id),
      },
    ]),
    executionSteps: [
      { id: "scope", label: "Loaded founders in scope from the operator snapshot", countLabel: pluralize(founders.length, "founder") },
      { id: "filter", label: "Checked support-area demand as a mentor-request proxy", countLabel: `${supportCounts.length} topics` },
      { id: "group", label: "Grouped demand themes by founder count", countLabel: `${topThemes.length} themes` },
      { id: "rank", label: "Ranked the strongest mentor-demand gaps", countLabel: `${topThemes.length} themes` },
    ],
    citations,
    artifacts: [
      buildMetricArtifact([
        { label: "Requested topics", value: String(topThemes.length), detail: "Distinct support themes" },
        { label: "Founders asking", value: String(uniqueFounderCount), detail: "In the current scope" },
        { label: "Mentors tracked", value: String(mentorSupply), detail: "Current mentor registry", tone: mentorSupply === 0 ? "warning" : "default" },
        { label: "Largest gap", value: largestGap?.label ?? "Mixed", detail: largestGap ? `${largestGap.value} founders` : "No concentration", tone: "warning" },
      ]),
      buildBarArtifact({
        title: "Top requested mentor themes",
        meta: `${topThemes.length} themes`,
        rows: topThemes.slice(0, 4).map((theme, index) => ({
          label: theme.label,
          value: theme.value,
          tone: index === 0 ? "warning" : "default",
        })),
      }),
      buildRecordListArtifact({
        title: "Most-requested mentor topics",
        meta: `${topThemes.length} records`,
        rows: topThemes.map((theme) => ({
          initials: buildInitials(theme.label),
          name: theme.label,
          sub: `${theme.value} founders asking for support`,
          reason: `Examples: ${theme.founders.slice(0, 2).map((detail) => detail.startupName).join(", ") || "No examples available"}`,
          tag: mentorSupply === 0 ? "Gap" : "Hot",
          tone: "warning",
          href: buildDirectoryHref(args.snapshot, theme.label),
        })),
        footerLabel: `Showing ${topThemes.length} of ${supportCounts.length}`,
        footerHref: buildDirectoryHref(args.snapshot, args.resolution.queryText),
      }),
    ],
    actions: [
      {
        id: "open-directory-mentor-demand",
        label: "Open directory for this query",
        href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
        tone: "primary",
      },
      ...(() => {
        const targetPortalIds = largestGap?.founders.map((detail) => detail.portalId) ?? [];
        const directRequestActions = buildAskRequestLoopActions({
          targetPortalIds,
          questionText: args.resolution.queryText,
          scopeLabel: pluralize(targetPortalIds.length, "founder"),
        }).map((action) => ({
          ...action,
          tone: "secondary" as const,
        }));
        if (directRequestActions.length > 0) {
          return directRequestActions;
        }

        return [{
          id: "campaign-mentor-demand",
          label: `Draft campaign to ${largestGap?.founders.length ?? 0} founders`,
          href: buildCampaignHref({
            snapshot: args.snapshot,
            purpose: "context_refresh",
            portalIds: targetPortalIds,
          }),
          tone: "secondary" as const,
        }] satisfies AskAction[];
      })(),
      {
        id: "open-operator-workspace",
        label: "Open operator workspace",
        href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).dashboard,
        tone: "secondary",
      },
    ],
    exportData: {
      filename: "mentor-demand.csv",
      columns: [
        { key: "topic", label: "Topic" },
        { key: "founderCount", label: "Founder count" },
        { key: "sampleStartups", label: "Sample startups" },
      ],
      rows: topThemes.map((theme) => ({
        topic: theme.label,
        founderCount: theme.value,
        sampleStartups: theme.founders.slice(0, 3).map((detail) => detail.startupName).join(", "),
      })),
    },
  } satisfies AskAnswerPayload;
}
