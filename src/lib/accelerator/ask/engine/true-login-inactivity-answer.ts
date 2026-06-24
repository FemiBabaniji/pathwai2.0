import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { buildAskRequestLoopActions } from "../action-native";
import type { AskAction, AskAnswerPayload, AskIntentResolution } from "../types";
import {
  activityAgeDays,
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
  formatDate,
  normalizeLabel,
  pluralize,
  truncateQuestion,
} from "./core";

export function buildTrueLoginInactivityAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const scopedSet = buildScopedFounderSet(args.snapshot.founderDetails, args.resolution.context.cohortLabel);
  const founders = scopedSet.founders;
  const oldest = founders
    .map((detail) => ({
      ageDays: activityAgeDays(detail.record.lastActivityAt) ?? 0,
      detail,
    }))
    .sort((left, right) => (
      right.ageDays - left.ageDays
      || compareRecency(left.detail.record, right.detail.record)
      || left.detail.startupName.localeCompare(right.detail.startupName)
    ));
  const silent = oldest.filter((item) => item.ageDays >= 14);
  const displayRows = (silent.length > 0 ? silent : oldest).slice(0, 6);
  const cohortRows = countByLabel((silent.length > 0 ? silent : oldest.slice(0, 6)).map((item) => normalizeLabel(item.detail.record.cohort)));
  const maxAge = oldest[0]?.ageDays ?? 0;
  const citations = displayRows.map(({ detail }) => buildCitation({
    id: `founder:${detail.portalId}`,
    kind: "founder",
    title: detail.startupName,
    summary: `Last portfolio activity ${formatDate(detail.record.lastActivityAt)}.`,
    href: buildFounderHref(args.snapshot, detail.portalId),
    portalId: detail.portalId,
  }));
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
    records: founders.map((detail) => ({ lastActivityAt: detail.record.lastActivityAt })),
  });
  const cohortFallback = args.resolution.context.cohortLabel && !scopedSet.matchedCohort
    ? `No exact cohort label matched "${args.resolution.context.cohortLabel}", so this answer uses the current founder snapshot instead.`
    : null;

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: silent.length > 0 && !freshness.warning ? "supported" : "warning",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: `Across ${pluralize(founders.length, "founder")}`,
    freshness,
    confidence: buildConfidence({
      label: "medium",
      score: 0.64,
      rationale: "This answer uses founder portfolio activity timestamps as a safe inactivity proxy because the deterministic Ask surface does not have direct auth-login telemetry.",
    }),
    blocks: buildBlocks([
      {
        kind: "paragraph",
        text: silent.length > 0
          ? `${pluralize(silent.length, "founder")} have gone 14+ days without portfolio activity in the current snapshot. This is a founder-activity proxy, not raw authentication telemetry.`
          : `No founders in scope have crossed the 14-day inactivity threshold based on portfolio activity. The stalest record in scope is ${maxAge} day${maxAge === 1 ? "" : "s"} old.`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: `${silent.length > 0 ? "Use these records as the lightest-weight re-engagement list before escalating to a broader cohort follow-up." : "The current founder snapshot looks recently active, so a broad inactivity campaign would be noisy right now."} ${cohortFallback ?? ""}`.trim(),
        citationIds: citations.slice(3, 5).map((citation) => citation.id),
      },
    ]),
    executionSteps: [
      { id: "scope", label: "Loaded founders in scope from the operator snapshot", countLabel: pluralize(founders.length, "founder") },
      { id: "filter", label: "Measured days since last portfolio activity", countLabel: `${oldest.length} founders` },
      { id: "group", label: "Grouped the quietest records by cohort", countLabel: `${cohortRows.length} cohorts` },
      { id: "rank", label: "Ranked the highest-priority re-engagement targets", countLabel: `${displayRows.length} founders` },
    ],
    citations,
    artifacts: [
      buildMetricArtifact([
        { label: "Silent 14+ days", value: String(silent.length), detail: "Portfolio activity proxy", tone: silent.length > 0 ? "warning" : "success" },
        { label: "Scoped founders", value: String(founders.length), detail: "Current founder snapshot" },
        { label: "Oldest gap", value: `${maxAge}d`, detail: "Max time since activity", tone: maxAge >= 14 ? "warning" : "default" },
        { label: "Active <14d", value: String(Math.max(0, founders.length - silent.length)), detail: "Recently active", tone: "success" },
      ]),
      buildBarArtifact({
        title: silent.length > 0 ? "Silent founders by cohort" : "Oldest activity by cohort",
        meta: silent.length > 0 ? `${silent.length} founders` : `${displayRows.length} founders`,
        rows: cohortRows.slice(0, 4).map((entry, index) => ({
          label: entry.label,
          value: entry.value,
          tone: silent.length > 0 && index === 0 ? "warning" : "default",
        })),
      }),
      buildRecordListArtifact({
        title: silent.length > 0 ? "Quiet founders" : "Oldest activity records",
        meta: `${displayRows.length} records`,
        rows: displayRows.map(({ ageDays, detail }) => ({
          initials: buildInitials(detail.founderName ?? detail.startupName),
          name: detail.founderName ?? detail.startupName,
          sub: `${detail.startupName} · ${normalizeLabel(detail.record.cohort)}`,
          reason: `Last portfolio activity ${formatDate(detail.record.lastActivityAt)}.`,
          tag: ageDays >= 14 ? "Silent" : "Recent",
          tone: ageDays >= 14 ? "warning" : "default",
          href: buildFounderHref(args.snapshot, detail.portalId),
        })),
        footerLabel: `Showing ${displayRows.length} of ${silent.length > 0 ? silent.length : founders.length}`,
        footerHref: buildDirectoryHref(args.snapshot, args.resolution.queryText),
      }),
    ],
    actions: silent.length > 0 ? [
      ...(() => {
        const targetPortalIds = silent.map((item) => item.detail.portalId);
        const directRequestActions = buildAskRequestLoopActions({
          targetPortalIds,
          questionText: args.resolution.queryText,
          scopeLabel: pluralize(targetPortalIds.length, "founder"),
        });
        if (directRequestActions.length > 0) {
          return directRequestActions;
        }

        return [{
          id: "campaign-inactivity",
          label: `Draft campaign to ${silent.length} founders`,
          href: buildCampaignHref({
            snapshot: args.snapshot,
            purpose: "context_refresh",
            portalIds: targetPortalIds,
          }),
          tone: "primary" as const,
        }] satisfies AskAction[];
      })(),
      {
        id: "open-directory-inactivity",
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
    ] : [
      {
        id: "open-operator-workspace",
        label: "Open operator workspace",
        href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).dashboard,
        tone: "primary",
      },
      {
        id: "open-directory-inactivity",
        label: "Open directory for this query",
        href: buildDirectoryHref(args.snapshot, args.resolution.queryText),
        tone: "secondary",
      },
    ],
    exportData: {
      filename: "inactivity-proxy.csv",
      columns: [
        { key: "startupName", label: "Startup" },
        { key: "founderName", label: "Founder" },
        { key: "cohort", label: "Cohort" },
        { key: "lastActivityAt", label: "Last activity" },
        { key: "ageDays", label: "Days since activity" },
      ],
      rows: oldest.map(({ ageDays, detail }) => ({
        startupName: detail.startupName,
        founderName: detail.founderName ?? "",
        cohort: detail.record.cohort ?? "",
        lastActivityAt: detail.record.lastActivityAt ?? "",
        ageDays,
      })),
    },
  } satisfies AskAnswerPayload;
}
