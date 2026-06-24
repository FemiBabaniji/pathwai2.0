import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { buildAskRequestLoopActions } from "../action-native";
import type {
  AskAction,
  AskAnswerPayload,
  AskArtifact,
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
  compareRecency,
  countByLabel,
  emptyActions,
  filterByCohort,
  formatDate,
  founderExportData,
  normalizeLabel,
  pluralize,
  readReason,
  truncateQuestion,
} from "./core";

export function buildUnsupportedAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
  });

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: "unsupported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: "Phase 1 curated operator intents only",
    freshness,
    confidence: buildConfidence({
      label: "low",
      score: 0.22,
      rationale: "The request was intentionally deferred because the required projection is not modeled reliably yet.",
    }),
    blocks: buildBlocks([
      {
        kind: "paragraph",
        text: args.resolution.reason ?? "This question is outside the supported Ask surface right now.",
      },
      {
        kind: "paragraph",
        text: "Phase 1 Ask supports stale profiles, low-signal profiles, cohort clusters, founder intros, mentor fits, campaign targets, recent changes, and single-founder summaries.",
      },
    ]),
    executionSteps: [
      {
        id: "intent",
        label: "Matched the question against the phase 1 Ask intent registry",
        countLabel: "catalog check",
      },
      {
        id: "guardrail",
        label: "Stopped before querying unsupported projections",
        detail: "avoids fabricated certainty",
      },
    ],
    citations: [],
    artifacts: [],
    actions: emptyActions(args.snapshot),
    exportData: null,
  } satisfies AskAnswerPayload;
}

export function buildStaleFoundersAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const founders = filterByCohort(args.snapshot.founderDetails, args.resolution.context.cohortLabel)
    .filter((detail) => Boolean(readReason(detail, "stale_profile")))
    .sort((left, right) => {
      const leftReason = readReason(left, "stale_profile");
      const rightReason = readReason(right, "stale_profile");
      const severityRank = { high: 0, medium: 1, low: 2 } as const;
      return (severityRank[leftReason?.severity ?? "low"] - severityRank[rightReason?.severity ?? "low"])
        || compareRecency(left.record, right.record)
        || left.startupName.localeCompare(right.startupName);
    });
  const highSeverityCount = founders.filter((detail) => readReason(detail, "stale_profile")?.severity === "high").length;
  const cohorts = countByLabel(founders.map((detail) => normalizeLabel(detail.record.cohort)));
  const topCohort = cohorts[0] ?? null;
  const citations = founders.slice(0, 6).map((detail) => {
    const reason = readReason(detail, "stale_profile");
    return buildCitation({
      id: `founder:${detail.portalId}`,
      kind: "founder",
      title: detail.startupName,
      summary: reason?.summary ?? `${detail.startupName} has stale operator signals.`,
      href: buildFounderHref(args.snapshot, detail.portalId),
      portalId: detail.portalId,
    });
  });
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
    records: founders.map((detail) => ({ lastActivityAt: detail.record.lastActivityAt })),
  });

  if (founders.length === 0) {
    return {
      questionText: args.resolution.queryText,
      intentId: args.resolution.intentId,
      status: "warning",
      title: truncateQuestion(args.resolution.title),
      scopeSummary: args.resolution.context.cohortLabel
        ? `No stale founders found in ${args.resolution.context.cohortLabel}`
        : "No stale founders found",
      freshness,
      confidence: buildConfidence({
        label: "high",
        score: 0.86,
        rationale: "The operator snapshot was checked directly and no founder records matched the stale-profile filter.",
      }),
      blocks: buildBlocks([
        {
          kind: "paragraph",
          text: args.resolution.context.cohortLabel
            ? `No founder records in ${args.resolution.context.cohortLabel} are currently flagged for stale profile signals.`
            : "No founder records are currently flagged for stale profile signals.",
        },
      ]),
      executionSteps: [
        { id: "scope", label: "Loaded founder details from the operator snapshot", countLabel: pluralize(args.snapshot.founderDetails.length, "record") },
        { id: "filter", label: "Filtered to stale-profile attention reasons", countLabel: "0 matches" },
      ],
      citations: [],
      artifacts: [],
      actions: emptyActions(args.snapshot),
      exportData: founderExportData({
        filename: "stale-founders.csv",
        details: founders,
        reasonKind: "stale_profile",
      }),
    } satisfies AskAnswerPayload;
  }

  const blocks = buildBlocks([
    {
      kind: "paragraph",
      text: `${pluralize(founders.length, "founder")} currently have stale portfolio signals in the operator snapshot. ${highSeverityCount > 0 ? `${pluralize(highSeverityCount, "record")} are high severity, which means the freshness gap is already large enough to reduce matching confidence.` : "Most cases are medium severity and still recoverable with a light-touch refresh."}`,
      citationIds: citations.slice(0, 3).map((citation) => citation.id),
    },
    {
      kind: "paragraph",
      text: topCohort
        ? `${topCohort.label} accounts for ${topCohort.value} of the stale cases, so a single cohort-level nudge is likely more efficient than isolated follow-up.`
        : "The stale cases are spread across multiple cohorts, so direct founder follow-up is the better first move.",
      citationIds: citations.slice(3, 5).map((citation) => citation.id),
    },
  ]);

  const artifacts: AskArtifact[] = [
    buildMetricArtifact([
      {
        label: "Stale founders",
        value: String(founders.length),
        detail: args.resolution.context.cohortLabel ? `Filtered to ${args.resolution.context.cohortLabel}` : "Across active founder records",
        tone: founders.length > 0 ? "warning" : "success",
      },
      {
        label: "High severity",
        value: String(highSeverityCount),
        detail: "Most urgent stale cases",
        tone: highSeverityCount > 0 ? "warning" : "default",
      },
      {
        label: "Largest cohort",
        value: topCohort ? `${topCohort.label}` : "Mixed",
        detail: topCohort ? `${topCohort.value} founders` : "No concentration",
      },
      {
        label: "Healthy records",
        value: String(Math.max(0, args.snapshot.founderDetails.length - founders.length)),
        detail: "Not currently stale",
        tone: "success",
      },
    ]),
    buildBarArtifact({
      title: "Stale founders by cohort",
      meta: pluralize(founders.length, "record"),
      rows: cohorts.slice(0, 4).map((entry, index) => ({
        label: entry.label,
        value: entry.value,
        tone: index === 0 ? "warning" : "default",
      })),
    }),
    buildTableArtifact({
      title: "Stale founder records",
      meta: `${pluralize(founders.length, "match")}`,
      columns: [
        { key: "startup", label: "Startup" },
        { key: "cohort", label: "Cohort" },
        { key: "reason", label: "Reason" },
        { key: "lastActivity", label: "Last activity" },
      ],
      rows: founders.slice(0, 8).map((detail) => ({
        startup: detail.startupName,
        cohort: detail.record.cohort ?? "Unspecified",
        reason: readReason(detail, "stale_profile")?.summary ?? "Stale profile",
        lastActivity: formatDate(detail.record.lastActivityAt),
      })),
    }),
  ];

  const directRequestActions = buildAskRequestLoopActions({
    targetPortalIds: founders.map((detail) => detail.portalId),
    questionText: args.resolution.queryText,
    scopeLabel: pluralize(founders.length, "stale founder"),
  });
  const actions: AskAction[] = [
    ...(directRequestActions.length > 0
      ? directRequestActions
      : [{
          id: "campaign-stale",
          label: `Draft stale-profile nudge for ${founders.length}`,
          href: buildCampaignHref({
            snapshot: args.snapshot,
            purpose: "stale_profile_nudge",
            portalIds: founders.map((detail) => detail.portalId),
          }),
          tone: "primary" as const,
        }]),
    {
      id: "open-first-founder",
      label: `Open ${founders[0]?.startupName} portal`,
      href: buildFounderHref(args.snapshot, founders[0].portalId),
      tone: "secondary",
    },
    {
      id: "open-directory",
      label: "Open directory",
      href: buildDirectoryHref(args.snapshot, "stale profile founders"),
      tone: "secondary",
    },
  ];

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: "warning",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: `Across ${pluralize(founders.length, "founder")}`,
    freshness,
    confidence: buildConfidence({
      label: "high",
      score: 0.92,
      rationale: "The answer comes from explicit stale-profile attention reasons already computed in the operator workspace snapshot.",
    }),
    blocks,
    executionSteps: [
      { id: "scope", label: "Loaded founder details from the operator snapshot", countLabel: pluralize(args.snapshot.founderDetails.length, "record") },
      { id: "filter", label: "Filtered to stale-profile attention reasons", countLabel: `${founders.length} matches` },
      { id: "group", label: "Grouped results by cohort to find concentration", countLabel: `${cohorts.length} cohorts` },
    ],
    citations,
    artifacts,
    actions,
    exportData: founderExportData({
      filename: "stale-founders.csv",
      details: founders,
      reasonKind: "stale_profile",
    }),
  } satisfies AskAnswerPayload;
}

export function buildLowSignalAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) {
  const founders = filterByCohort(args.snapshot.founderDetails, args.resolution.context.cohortLabel)
    .filter((detail) => Boolean(readReason(detail, "sparse_profile")))
    .sort((left, right) => (
      (left.readinessScore ?? 0) - (right.readinessScore ?? 0)
      || left.startupName.localeCompare(right.startupName)
    ));
  const missingIntentCount = founders.filter((detail) => Boolean(readReason(detail, "missing_networking_intent"))).length;
  const citations = founders.slice(0, 6).map((detail) => buildCitation({
    id: `founder:${detail.portalId}`,
    kind: "founder",
    title: detail.startupName,
    summary: readReason(detail, "sparse_profile")?.summary ?? `${detail.startupName} is low signal.`,
    href: buildFounderHref(args.snapshot, detail.portalId),
    portalId: detail.portalId,
  }));
  const freshness = buildFreshness({
    generatedAt: args.snapshot.generatedAt,
  });

  const blocks = founders.length > 0
    ? buildBlocks([
      {
        kind: "paragraph",
        text: `${pluralize(founders.length, "founder")} still do not have enough normalized profile signal for reliable search, matching, or operator routing. ${pluralize(missingIntentCount, "record")} also lack clear networking intent, which usually means founder asks are still too vague for targeted introductions.`,
        citationIds: citations.slice(0, 3).map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: "The cleanest intervention is a short profile-refresh campaign followed by manual review of the weakest records before they flow back into matching or mentor suggestion surfaces.",
        citationIds: citations.slice(3, 5).map((citation) => citation.id),
      },
    ])
    : buildBlocks([
      {
        kind: "paragraph",
        text: "No low-signal founder profiles are currently flagged in the operator snapshot.",
      },
    ]);

  const artifacts: AskArtifact[] = founders.length > 0
    ? [
      buildMetricArtifact([
        { label: "Low-signal founders", value: String(founders.length), detail: "Profiles missing core signals", tone: "warning" },
        { label: "Missing intent", value: String(missingIntentCount), detail: "No clear asks or open-to signals", tone: missingIntentCount > 0 ? "warning" : "default" },
        { label: "Median readiness", value: String(Math.round(founders.reduce((sum, detail) => sum + (detail.readinessScore ?? 0), 0) / founders.length)), detail: "Among low-signal records" },
        { label: "Reviewed founder set", value: String(args.snapshot.founderDetails.length), detail: "Active records in snapshot" },
      ]),
      buildTableArtifact({
        title: "Low-signal founders",
        meta: pluralize(founders.length, "match"),
        columns: [
          { key: "startup", label: "Startup" },
          { key: "readiness", label: "Readiness" },
          { key: "cohort", label: "Cohort" },
          { key: "reason", label: "Reason" },
        ],
        rows: founders.slice(0, 8).map((detail) => ({
          startup: detail.startupName,
          readiness: detail.readinessLabel ?? String(detail.readinessScore ?? 0),
          cohort: detail.record.cohort ?? "Unspecified",
          reason: readReason(detail, "sparse_profile")?.summary ?? "Low signal",
        })),
      }),
    ]
    : [];

  const actions: AskAction[] = founders.length > 0
    ? (() => {
      const directRequestActions = buildAskRequestLoopActions({
        targetPortalIds: founders.map((detail) => detail.portalId),
        questionText: args.resolution.queryText,
        scopeLabel: pluralize(founders.length, "low-signal founder"),
      });

      return [
        ...(directRequestActions.length > 0
          ? directRequestActions
          : [{
              id: "campaign-low-signal",
              label: `Draft low-signal nudge for ${founders.length}`,
              href: buildCampaignHref({
                snapshot: args.snapshot,
                purpose: "stale_profile_nudge",
                portalIds: founders.map((detail) => detail.portalId),
              }),
              tone: "primary" as const,
            }]),
        {
          id: "open-low-signal",
          label: "Open attention queue",
          href: buildAcceleratorWorkspacePaths(args.snapshot.tenantSlug).dashboard,
          tone: "secondary" as const,
        },
      ] satisfies AskAction[];
    })()
    : emptyActions(args.snapshot);

  return {
    questionText: args.resolution.queryText,
    intentId: args.resolution.intentId,
    status: founders.length === 0 ? "warning" : freshness.warning ? "warning" : "supported",
    title: truncateQuestion(args.resolution.title),
    scopeSummary: founders.length === 0 ? "No low-signal founders found" : `Across ${pluralize(founders.length, "founder")}`,
    freshness,
    confidence: buildConfidence({
      label: "high",
      score: founders.length === 0 ? 0.84 : 0.9,
      rationale: "The answer is grounded in the sparse-profile attention reasons and readiness scoring already present in the operator snapshot.",
    }),
    blocks,
    executionSteps: [
      { id: "scope", label: "Loaded founder details from the operator snapshot", countLabel: pluralize(args.snapshot.founderDetails.length, "record") },
      { id: "filter", label: "Filtered to sparse-profile attention reasons", countLabel: `${founders.length} matches` },
    ],
    citations,
    artifacts,
    actions,
    exportData: founderExportData({
      filename: "low-signal-founders.csv",
      details: founders,
      reasonKind: "sparse_profile",
    }),
  } satisfies AskAnswerPayload;
}
