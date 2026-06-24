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
  compareRecency,
  countByLabel,
  emptyActions,
  founderExportData,
  normalizeLabel,
  pluralize,
  readReason,
  readSupportReason,
  truncateQuestion,
} from "./core";

export function buildGoalStallDetectionAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const scopedSet = buildScopedFounderSet(args.snapshot.founderDetails, args.resolution.context.cohortLabel);
  const scopedFounders = scopedSet.founders.filter((detail) => detail.record.goals.length > 0);
  const founders = scopedFounders.length > 0 ? scopedFounders : scopedSet.founders;
  const candidates = founders
    .map((detail) => {
      const stale = readReason(detail, "stale_profile");
      const sparse = readReason(detail, "sparse_profile");
      const blockerCount = detail.record.supportQuestions.length + detail.record.supportAreas.length;
      const riskScore = (stale ? 3 : 0) + (sparse ? 2 : 0) + (blockerCount > 0 ? 1 : 0);
      return {
        blockerCount,
        detail,
        riskScore,
        sparse,
        stale,
      };
    })
    .filter((item) => item.riskScore > 0)
    .sort((left, right) => (
      right.riskScore - left.riskScore
      || right.blockerCount - left.blockerCount
      || compareRecency(left.detail.record, right.detail.record)
      || left.detail.startupName.localeCompare(right.detail.startupName)
    ));
  const atRisk = candidates.slice(0, 6);
  const cohorts = countByLabel(atRisk.map((item) => normalizeLabel(item.detail.record.cohort)));
  const supports = countByLabel(atRisk.flatMap((item) => item.detail.record.supportAreas));
  const topCohort = cohorts[0] ?? null;
  const topSupport = supports[0] ?? null;
  const staleCount = candidates.filter((item) => Boolean(item.stale)).length;
  const blockerCount = atRisk.filter((item) => item.blockerCount > 0).length;
  const cohortFallback = args.resolution.context.cohortLabel && !scopedSet.matchedCohort
    ? `No exact cohort label matched "${args.resolution.context.cohortLabel}", so this uses the current founder snapshot instead.`
    : null;
  const citations = atRisk.map(({ detail }) => buildCitation({
    id: `founder:${detail.portalId}`,
    kind: "founder",
    title: detail.startupName,
    summary: readSupportReason(detail),
    href: buildFounderHref(args.snapshot, detail.portalId),
    portalId: detail.portalId,
  }));
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
    records: founders.map((detail) => ({ lastActivityAt: detail.record.lastActivityAt })),
  });

  if (atRisk.length === 0) {
    return {
      questionText: args.resolution.queryText,
      intentId: args.resolution.intentId,
      status: "warning",
      title: truncateQuestion(args.resolution.title),
      scopeSummary: `Across ${pluralize(founders.length, "founder")}`,
      freshness,
      confidence: buildConfidence({
        label: "low",
        score: 0.38,
        rationale: "No founders in scope had enough stale-profile or active help signal to justify a goal-slippage proxy.",
      }),
      blocks: buildBlocks([
        {
          kind: "paragraph",
          text: "No founders in scope show a strong goal-slippage proxy right now. This Ask flow uses stale profile freshness and active help requests as the closest live stand-in for goal progress until normalized milestone telemetry is persisted.",
        },
        ...(cohortFallback ? [{
          kind: "paragraph" as const,
          text: cohortFallback,
        }] : []),
      ]),
      executionSteps: [
        { id: "scope", label: "Loaded founders with primary goals from the operator snapshot", countLabel: pluralize(founders.length, "founder") },
        { id: "filter", label: "Checked stale profile and active help signals as a goal-slippage proxy", countLabel: "0 founders" },
        { id: "rank", label: "Confirmed that no follow-up targets crossed the current proxy threshold", countLabel: "0 founders" },
      ],
      citations: [],
      artifacts: [
        buildMetricArtifact([
          { label: "At-risk", value: "0", detail: "No proxy matches", tone: "success" },
          { label: "Scoped founders", value: String(founders.length), detail: "With at least one goal" },
          { label: "Stale signal", value: "0", detail: "No urgent refresh gap" },
          { label: "Active asks", value: "0", detail: "No blocker-like help requests" },
        ]),
      ],
      actions: emptyActions(args.snapshot),
      exportData: founderExportData({
        filename: "goal-stall-proxy.csv",
        details: [],
      }),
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
      score: 0.68,
      rationale: "The answer uses stale-profile freshness and active help requests as a bounded proxy for primary-goal slippage because normalized milestone telemetry is not persisted yet.",
    }),
    blocks: buildBlocks([
      {
        kind: "paragraph",
        text: `Using stale profile freshness and active help requests as the closest live proxy for primary-goal slippage, ${pluralize(atRisk.length, "founder")} currently need follow-up on their first program goal.`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: `${topSupport ? `${topSupport.label} is the most common blocker theme in this group.` : "The current risk set is spread across multiple blocker themes."} ${topCohort ? `${topCohort.label} holds the largest concentration with ${topCohort.value} founders.` : "No single cohort dominates the current proxy set."} ${cohortFallback ?? ""}`.trim(),
        citationIds: citations.slice(3, 5).map((citation) => citation.id),
      },
      {
        kind: "heading",
        text: "Recommended next steps",
      },
      {
        kind: "paragraph",
        text: `Start with a light-touch context refresh for these ${atRisk.length} founders, then triage the ones asking for ${topSupport?.label ?? "targeted support"} before widening the intervention.`,
      },
    ]),
    executionSteps: [
      { id: "scope", label: "Loaded founders with primary goals from the operator snapshot", countLabel: pluralize(founders.length, "founder") },
      { id: "filter", label: "Filtered to stale-profile and active help signals as a goal-slippage proxy", countLabel: `${candidates.length} candidates` },
      { id: "group", label: "Grouped the riskiest founders by cohort and blocker theme", countLabel: `${cohorts.length} cohorts` },
      { id: "rank", label: "Ranked the strongest operator follow-up targets", countLabel: `${atRisk.length} founders` },
    ],
    citations,
    artifacts: [
      buildMetricArtifact([
        { label: "At-risk", value: String(atRisk.length), detail: "Goal-slippage proxy", tone: "warning" },
        { label: "Stale signal", value: String(staleCount), detail: "Need fresher founder context", tone: staleCount > 0 ? "warning" : "default" },
        { label: "With blockers", value: String(blockerCount), detail: "Help requests or support areas" },
        { label: "Healthy records", value: String(Math.max(0, founders.length - atRisk.length)), detail: "Not in the proxy set", tone: "success" },
      ]),
      buildBarArtifact({
        title: "At-risk founders by cohort",
        meta: `${atRisk.length} founders`,
        rows: cohorts.slice(0, 4).map((entry, index) => ({
          label: entry.label,
          value: entry.value,
          tone: index === 0 ? "warning" : "default",
        })),
      }),
      buildRecordListArtifact({
        title: "At-risk founders",
        meta: `${atRisk.length} records`,
        rows: atRisk.map(({ detail }) => ({
          initials: buildInitials(detail.founderName ?? detail.startupName),
          name: detail.founderName ?? detail.startupName,
          sub: `${detail.startupName} · ${normalizeLabel(detail.record.cohort)}`,
          reason: readSupportReason(detail),
          tag: detail.record.supportQuestions.length > 0 ? "Blocker" : "Stale",
          tone: "warning",
          href: buildFounderHref(args.snapshot, detail.portalId),
        })),
        footerLabel: `Showing ${atRisk.length} of ${atRisk.length}`,
        footerHref: buildDirectoryHref(args.snapshot, "goal slippage proxy"),
      }),
    ],
    actions: [
      ...(() => {
        const targetPortalIds = atRisk.map(({ detail }) => detail.portalId);
        const directRequestActions = buildAskRequestLoopActions({
          targetPortalIds,
          questionText: args.resolution.queryText,
          scopeLabel: pluralize(targetPortalIds.length, "founder"),
        });
        if (directRequestActions.length > 0) {
          return directRequestActions;
        }

        return [{
          id: "campaign-goal-stall",
          label: `Draft campaign to ${atRisk.length} founders`,
          href: buildCampaignHref({
            snapshot: args.snapshot,
            purpose: "context_refresh",
            portalIds: targetPortalIds,
          }),
          tone: "primary" as const,
        }] satisfies AskAction[];
      })(),
      {
        id: "open-directory-goal-stall",
        label: "Open directory for this query",
        href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
        tone: "secondary",
      },
      {
        id: "open-operator-workspace",
        label: "Open operator workspace",
        href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).dashboard,
        tone: "secondary",
      },
    ],
    exportData: founderExportData({
      filename: "goal-stall-proxy.csv",
      details: atRisk.map((item) => item.detail),
      reasonKind: "stale_profile",
    }),
  } satisfies AskAnswerPayload;
}
