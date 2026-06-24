import type { FounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import type {
  AcceleratorRequestCycle,
  AcceleratorRequestWorkspace,
  AcceleratorRequestWorkspaceItem,
} from "@/lib/accelerator/request-workspace";
import {
  buildTenantCohortInsights,
  type TenantPortfolioIndex,
  type TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { compareIsoDesc, formatDateTime } from "./results-workspace-shared";
import type {
  AcceleratorSponsorReport,
  OperatorFeedItem,
  SponsorReportCycle,
  SponsorReportHighlight,
  SponsorReportSpotlight,
} from "./results-workspace-types";

type RequestCycleSummary = {
  request: AcceleratorRequestWorkspaceItem;
  cycle: AcceleratorRequestCycle;
};

function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count.toLocaleString("en-US")} ${count === 1 ? singular : plural}`;
}

function countDistinct(values: ReadonlyArray<string | null | undefined>) {
  return new Set(
    values
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter(Boolean)
      .map((value) => value.toLowerCase()),
  ).size;
}

function readCycleLastActivityAt(cycle: AcceleratorRequestCycle) {
  return cycle.recipients
    .map((recipient) => recipient.lastActivityAt)
    .sort(compareIsoDesc)[0]
    ?? cycle.sentAt
    ?? cycle.scheduledAt
    ?? cycle.createdAt;
}

function isCycleLive(cycle: AcceleratorRequestCycle) {
  if (!cycle.sentAt && !cycle.scheduledAt) {
    return false;
  }

  if (!cycle.dueAt) {
    return true;
  }

  return Date.parse(cycle.dueAt) >= Date.now();
}

function buildRequestCycleHref(args: {
  cycleKey: string;
  requestSlug: string;
  tenantSlug: string;
}) {
  const paths = buildAcceleratorWorkspacePaths(args.tenantSlug);
  const params = new URLSearchParams({
    cycle: args.cycleKey,
    request: args.requestSlug,
  });
  return `${paths.requests}?${params.toString()}`;
}

function buildRecordSearchHref(args: {
  query: string;
  tenantSlug: string;
}) {
  const paths = buildAcceleratorWorkspacePaths(args.tenantSlug);
  const params = new URLSearchParams({
    q: args.query,
  });
  return `${paths.records}?${params.toString()}`;
}

function buildCycleStatusLabel(cycle: AcceleratorRequestCycle) {
  if (cycle.dueAt && Date.parse(cycle.dueAt) < Date.now()) {
    return "Closed";
  }

  if (!cycle.sentAt && cycle.scheduledAt) {
    return "Scheduled";
  }

  return "Live";
}

function buildSponsorCycleSummaries(args: {
  requests: readonly AcceleratorRequestWorkspaceItem[];
  tenantSlug: string;
}) {
  const cycleSummaries = args.requests.flatMap((request) => (
    request.cycles.map((cycle) => ({
      request,
      cycle,
    }) satisfies RequestCycleSummary)
  ));
  const visibleCycles = (cycleSummaries.some(({ cycle }) => isCycleLive(cycle))
    ? cycleSummaries.filter(({ cycle }) => isCycleLive(cycle))
    : cycleSummaries)
    .sort((left, right) => compareIsoDesc(readCycleLastActivityAt(left.cycle), readCycleLastActivityAt(right.cycle)))
    .slice(0, 3);

  return visibleCycles.map(({ request, cycle }) => {
    const responseRate = cycle.targetCount > 0
      ? Math.round((cycle.submittedCount / cycle.targetCount) * 100)
      : 0;
    const detailParts = [
      `${cycle.submittedCount.toLocaleString("en-US")} of ${cycle.targetCount.toLocaleString("en-US")} submitted`,
      cycle.dueAt
        ? `Due ${formatDateTime(cycle.dueAt)}`
        : cycle.sentAt
          ? `Sent ${formatDateTime(cycle.sentAt)}`
          : cycle.scheduledAt
            ? `Scheduled ${formatDateTime(cycle.scheduledAt)}`
            : "Awaiting launch",
    ];

    return {
      id: `${request.template.questionnaireSlug}:${cycle.cycleKey}`,
      title: `${request.template.title} · ${cycle.cycleLabel}`,
      responseLabel: `${responseRate}% response rate`,
      detail: detailParts.join(" · "),
      href: buildRequestCycleHref({
        cycleKey: cycle.cycleKey,
        requestSlug: request.template.questionnaireSlug,
        tenantSlug: args.tenantSlug,
      }),
      statusLabel: buildCycleStatusLabel(cycle),
    } satisfies SponsorReportCycle;
  });
}

function buildSpotlightDetail(record: TenantPortfolioIndexRecord) {
  if (record.headline) {
    return record.headline;
  }

  if (record.goals[0]) {
    return `Current goal: ${record.goals[0]}`;
  }

  if (record.supportAreas.length > 0) {
    return `Current support focus: ${record.supportAreas.slice(0, 2).join(" · ")}`;
  }

  if (record.expertiseOffered.length > 0) {
    return `Founder can contribute on ${record.expertiseOffered.slice(0, 2).join(" · ")}`;
  }

  if (record.readinessLabel) {
    return `${record.readinessLabel} readiness signal available.`;
  }

  return "Recent portfolio activity is available in the accelerator record.";
}

function buildSpotlightTags(record: TenantPortfolioIndexRecord) {
  const seen = new Set<string>();
  const tags = [
    record.stage,
    record.cohort,
    record.industries[0] ?? null,
    record.supportAreas[0] ?? null,
  ].filter((value): value is string => typeof value === "string" && value.trim().length > 0);

  return tags.filter((value) => {
    const key = value.trim().toLowerCase();
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  }).slice(0, 3);
}

function buildSponsorSpotlights(args: {
  index: TenantPortfolioIndex;
  tenantSlug: string;
}) {
  return [...args.index.records]
    .sort((left, right) => (
      compareIsoDesc(left.lastActivityAt ?? left.updatedAt ?? left.publishedAt, right.lastActivityAt ?? right.updatedAt ?? right.publishedAt)
      || left.startupName.localeCompare(right.startupName)
    ))
    .slice(0, 3)
    .map((record) => ({
      id: record.portalId,
      startupName: record.startupName,
      founderName: record.founderName,
      headline: record.headline,
      detail: buildSpotlightDetail(record),
      href: buildRecordSearchHref({
        query: record.startupName,
        tenantSlug: args.tenantSlug,
      }),
      stage: record.stage,
      cohort: record.cohort,
      tags: buildSpotlightTags(record),
    } satisfies SponsorReportSpotlight));
}

function buildFallbackHighlights(args: {
  campaignLaunchCount: number;
  cohortCount: number;
  founderUpdateCount: number;
  liveCycleCount: number;
  responseRate: number;
  submittedCount: number;
  targetCount: number;
  ventureCount: number;
}) {
  const highlights: SponsorReportHighlight[] = [];

  if (args.liveCycleCount > 0) {
    highlights.push({
      id: "reporting-cadence",
      title: "Reporting cadence is live",
      summary: `${pluralize(args.submittedCount, "submission")} landed across ${pluralize(args.liveCycleCount, "active cycle")} with a ${args.responseRate}% response rate on ${pluralize(args.targetCount, "targeted founder")}.`,
      tone: args.responseRate >= 50 ? "positive" : "neutral",
    });
  }

  if (args.founderUpdateCount > 0) {
    highlights.push({
      id: "founder-updates",
      title: "Fresh founder updates are flowing in",
      summary: `${pluralize(args.founderUpdateCount, "founder")} generated new submission or mapped profile activity in the current reporting window.`,
      tone: "positive",
    });
  }

  if (args.campaignLaunchCount > 0) {
    highlights.push({
      id: "campaign-coverage",
      title: "Program communications are active",
      summary: `${pluralize(args.campaignLaunchCount, "campaign")} has been sent or scheduled across the accelerator to keep sponsors and operators aligned on current asks.`,
      tone: "neutral",
    });
  }

  if (highlights.length === 0 && args.ventureCount > 0) {
    highlights.push({
      id: "portfolio-coverage",
      title: "Portfolio coverage is established",
      summary: `${pluralize(args.ventureCount, "venture")} is currently represented across ${pluralize(args.cohortCount, "cohort")} in the accelerator workspace.`,
      tone: "neutral",
    });
  }

  return highlights;
}

function buildSponsorHighlights(args: {
  campaignLaunchCount: number;
  founderUpdateCount: number;
  index: TenantPortfolioIndex;
  liveCycleCount: number;
  responseRate: number;
  submittedCount: number;
  targetCount: number;
  ventureCount: number;
}) {
  const cohortHighlights = buildTenantCohortInsights({
    index: args.index,
  })
    .filter((insight) => !/^Low-signal\b/i.test(insight.title))
    .map((insight) => ({
      id: `${insight.capability}:${insight.title.toLowerCase()}`,
      title: insight.title,
      summary: insight.summary,
      tone: insight.priority === "high"
        ? "attention"
        : insight.priority === "medium"
          ? "positive"
          : "neutral",
    } satisfies SponsorReportHighlight));

  const merged = [
    ...cohortHighlights,
    ...buildFallbackHighlights({
      campaignLaunchCount: args.campaignLaunchCount,
      cohortCount: countDistinct(args.index.records.map((record) => record.cohort)),
      founderUpdateCount: args.founderUpdateCount,
      liveCycleCount: args.liveCycleCount,
      responseRate: args.responseRate,
      submittedCount: args.submittedCount,
      targetCount: args.targetCount,
      ventureCount: args.ventureCount,
    }),
  ];

  return [...new Map(merged.map((highlight) => [highlight.id, highlight] as const)).values()].slice(0, 3);
}

export function buildAcceleratorSponsorReport(args: {
  campaignRecords: readonly FounderNotificationCampaignRecord[];
  index: TenantPortfolioIndex;
  items: readonly OperatorFeedItem[];
  requestWorkspace: AcceleratorRequestWorkspace;
  tenantSlug: string;
}): AcceleratorSponsorReport {
  const cycleSummaries = buildSponsorCycleSummaries({
    requests: args.requestWorkspace.requests,
    tenantSlug: args.tenantSlug,
  });
  const liveCycleSummaries = args.requestWorkspace.requests.flatMap((request) => request.cycles)
    .filter((cycle) => isCycleLive(cycle));
  const reportingCycles = liveCycleSummaries.length > 0
    ? liveCycleSummaries
    : args.requestWorkspace.requests.flatMap((request) => request.cycles);
  const targetedFounderCount = reportingCycles.reduce((total, cycle) => total + cycle.targetCount, 0);
  const submittedCount = reportingCycles.reduce((total, cycle) => total + cycle.submittedCount, 0);
  const responseRate = targetedFounderCount > 0
    ? Math.round((submittedCount / targetedFounderCount) * 100)
    : 0;
  const cohortCount = countDistinct(args.index.records.map((record) => record.cohort));
  const founderUpdateCount = new Set(
    args.items
      .filter((item) => item.category === "submission_received" || item.category === "profile_updated_from_submission")
      .map((item) => item.founderPortalId)
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0),
  ).size;
  const submissionCount = args.items.filter((item) => item.category === "submission_received").length;
  const profileUpdateCount = args.items.filter((item) => item.category === "profile_updated_from_submission").length;
  const campaignLaunchCount = args.campaignRecords
    .filter((campaign) => campaign.status === "sent" || campaign.status === "scheduled")
    .length;

  const metrics = [
    {
      id: "ventures",
      label: "Ventures tracked",
      value: args.index.recordCount.toLocaleString("en-US"),
      detail: `${pluralize(cohortCount, "cohort")} represented`,
    },
    {
      id: "cycles",
      label: "Live reporting cycles",
      value: reportingCycles.length.toLocaleString("en-US"),
      detail: `${pluralize(args.requestWorkspace.requests.length, "request template")} in rotation`,
    },
    {
      id: "responses",
      label: "Responses captured",
      value: submittedCount.toLocaleString("en-US"),
      detail: targetedFounderCount > 0
        ? `${responseRate}% response rate across ${pluralize(targetedFounderCount, "targeted founder")}`
        : "No founder reporting cycles have launched yet",
    },
    {
      id: "updates",
      label: "Founder updates",
      value: founderUpdateCount.toLocaleString("en-US"),
      detail: `${pluralize(submissionCount, "submission")} and ${pluralize(profileUpdateCount, "mapped profile update")} in the current window`,
    },
  ];

  const summary = `${pluralize(args.index.recordCount, "venture")} across ${pluralize(cohortCount, "cohort")} are currently represented in the accelerator workspace, with ${pluralize(submittedCount, "submission")} captured across ${pluralize(reportingCycles.length, "reporting cycle")}.`;

  return {
    metrics,
    highlights: buildSponsorHighlights({
      campaignLaunchCount,
      founderUpdateCount,
      index: args.index,
      liveCycleCount: reportingCycles.length,
      responseRate,
      submittedCount,
      targetCount: targetedFounderCount,
      ventureCount: args.index.recordCount,
    }),
    cycles: cycleSummaries,
    summary,
    spotlights: buildSponsorSpotlights({
      index: args.index,
      tenantSlug: args.tenantSlug,
    }),
  };
}
