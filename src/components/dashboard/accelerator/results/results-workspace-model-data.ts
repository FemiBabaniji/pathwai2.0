import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { AcceleratorRequestRecipientStatus } from "@/lib/accelerator/request-workspace";
import type {
  AcceleratorResultsWorkspace as AcceleratorResultsWorkspaceData,
  OperatorFeedItem,
  OperatorFeedItemCategory,
  ResultsPortfolioRecord,
} from "@/lib/accelerator/results-workspace";
import { parseTimeMs } from "./results-workspace-model-formatters";
import type { OperatorSurfaceData, ResultRow, ResultRowTone } from "./results-workspace-model-types";

const RESULTS_TIMEZONE = "UTC";

export function buildOperatorSurfaceData(
  workspace: AcceleratorResultsWorkspaceData,
  nowMs: number,
): OperatorSurfaceData {
  const sortedItems = [...workspace.items].sort(compareIsoDesc);
  const portfolioByPortalId = new Map(
    workspace.portfolioRecords.map((record) => [record.portalId, record] as const),
  );
  const itemsByPortalId = new Map<string, OperatorFeedItem[]>();

  for (const item of sortedItems) {
    if (!item.founderPortalId) continue;
    const bucket = itemsByPortalId.get(item.founderPortalId) ?? [];
    bucket.push(item);
    itemsByPortalId.set(item.founderPortalId, bucket);
  }

  const requestRows = workspace.requests
    .flatMap((request) => request.cycles.flatMap((cycle) => cycle.recipients.map((recipient) => (
      buildResultRow({
        cycleCampaignId: cycle.campaignId,
        cycleCreatedAt: cycle.createdAt,
        cycleKey: cycle.cycleKey,
        cycleSentAt: cycle.sentAt,
        founderItems: itemsByPortalId.get(recipient.portalId) ?? [],
        portfolioRecord: portfolioByPortalId.get(recipient.portalId) ?? null,
        recipient,
        requestSlug: request.template.questionnaireSlug,
        requestTitle: request.template.title,
      })
    ))))
    .sort(compareResultRowsDesc);

  const resultRows = requestRows.length > 0
    ? requestRows
    : workspace.portfolioRecords
      .map((record) => buildFallbackResultRow(record))
      .sort(compareResultRowsDesc);
  const directoryMatches = workspace.portfolioRecords
    .map((record) => buildDirectoryMatch(record))
    .sort((left, right) => compareIsoDesc(left.profile.updatedAt, right.profile.updatedAt));
  const signalItems = sortedItems.filter((item) => (
    item.category === "profile_updated_from_submission"
    || item.category === "delivery_failed"
  ));
  const thisWeekSubmissionCount = sortedItems.filter((item) => (
    item.category === "submission_received" && isWithinLastDays(item.at, 7, nowMs)
  )).length;
  const previousWeekCount = sortedItems.filter((item) => (
    item.category === "submission_received" && isBetweenDays(item.at, 7, 14, nowMs)
  )).length;
  const formTypesThisWeek = new Set(
    resultRows
      .filter((row) => isWithinLastDays(row.latestAt, 7, nowMs))
      .filter((row) => row.status === "review" || row.status === "complete")
      .map((row) => row.formTitle),
  ).size;

  return {
    activityGroups: buildActivityGroups(sortedItems, nowMs),
    directoryMatches,
    formTypesThisWeek,
    founderCount: workspace.founderCount,
    latestSubmissionAt: resultRows.find((row) => (
      row.status === "review" || row.status === "complete"
    ))?.latestAt
      ?? sortedItems.find((item) => (
        item.category === "submission_received"
        || item.category === "profile_updated_from_submission"
      ))?.at
      ?? workspace.generatedAt,
    needsAttentionCount: requestRows.length > 0
      ? resultRows.filter((row) => (
        row.status === "partial" || row.status === "failed" || row.status === "draft"
      )).length
      : 0,
    overdueCount: requestRows.length > 0
      ? resultRows.filter((row) => row.status === "failed" || row.status === "partial").length
      : 0,
    resultRows,
    signalCount: signalItems.length,
    signalSummary: signalItems.length > 0
      ? signalItems.slice(0, 3).map((item) => readActivitySignalLabel(item.category)).join(" · ")
      : "profile changes · follow-up",
    stageBreakdown: buildStageBreakdown(directoryMatches),
    submissionCount: requestRows.length > 0
      ? resultRows.filter((row) => row.status === "review" || row.status === "complete").length
      : 0,
    suggestedPrompts: buildSuggestedPrompts(resultRows, directoryMatches),
    thisWeekDelta: thisWeekSubmissionCount - previousWeekCount,
    thisWeekSubmissionCount,
  };
}

function buildDirectoryMatch(record: ResultsPortfolioRecord): AcceleratorNetworkDirectoryMatch {
  return {
    confidence: null,
    inferenceMode: "rules",
    inferenceModel: null,
    inferenceProvider: null,
    matchedSignals: [],
    profile: record.directoryProfile,
    reasons: [],
    relationshipSummary: null,
    score: 0,
  };
}

function buildResultRow(args: {
  cycleCampaignId: string;
  cycleCreatedAt: string | null;
  cycleKey: string;
  cycleSentAt: string | null;
  founderItems: readonly OperatorFeedItem[];
  portfolioRecord: ResultsPortfolioRecord | null;
  recipient: {
    answerPreview?: string | null;
    answerPrompt?: string | null;
    answerSource?: "response" | "draft" | null;
    founderName: string | null;
    lastActivityAt: string | null;
    portalId: string;
    startupName: string | null;
    status: AcceleratorRequestRecipientStatus;
    submittedAt: string | null;
  };
  requestSlug: string;
  requestTitle: string;
}): ResultRow {
  const latestItem = args.founderItems.find((item) => (
    item.campaignId === args.cycleCampaignId
    || (item.requestSlug === args.requestSlug && (!item.cycleKey || item.cycleKey === args.cycleKey))
  )) ?? null;
  const status = readResultTone({
    latestItem,
    recipientStatus: args.recipient.status,
  });

  return {
    founderName: args.recipient.founderName ?? args.portfolioRecord?.founderName ?? null,
    founderSubline: [
      args.recipient.founderName ?? args.portfolioRecord?.founderName,
      args.portfolioRecord?.stage ?? args.portfolioRecord?.cohort,
    ].filter(Boolean).join(" · "),
    answerPreview: args.recipient.answerPreview ?? null,
    answerPrompt: args.recipient.answerPrompt ?? null,
    answerSource: args.recipient.answerSource ?? null,
    formDate: args.recipient.submittedAt
      ?? args.recipient.lastActivityAt
      ?? args.cycleSentAt
      ?? args.cycleCreatedAt,
    formTitle: args.requestTitle,
    id: `${args.cycleCampaignId}:${args.recipient.portalId}`,
    latestAt: latestItem?.at
      ?? args.recipient.lastActivityAt
      ?? args.cycleSentAt
      ?? args.cycleCreatedAt,
    openHref: latestItem?.links[0]?.href ?? null,
    portalId: args.recipient.portalId,
    startupName: args.recipient.startupName ?? args.portfolioRecord?.startupName ?? "Founder",
    status,
    statusDetail: readResultStatusDetail({
      latestItem,
      recipientStatus: args.recipient.status,
      status,
    }),
    summary: readResultSummary({
      latestItem,
      portfolioRecord: args.portfolioRecord,
      requestTitle: args.requestTitle,
    }),
    summaryAccent: latestItem?.category === "profile_updated_from_submission"
      || latestItem?.category === "submission_received",
  };
}

function buildFallbackResultRow(record: ResultsPortfolioRecord): ResultRow {
  return {
    founderName: record.founderName,
    founderSubline: [record.founderName, record.stage ?? record.cohort].filter(Boolean).join(" · "),
    answerPreview: null,
    answerPrompt: null,
    answerSource: null,
    formDate: record.lastActivityAt ?? record.updatedAt,
    formTitle: "Founder profile",
    id: `portfolio:${record.portalId}`,
    latestAt: record.lastActivityAt ?? record.updatedAt,
    openHref: null,
    portalId: record.portalId,
    startupName: record.startupName,
    status: "draft",
    statusDetail: "No active request cycle yet",
    summary: record.headline ?? record.goals[0] ?? "Founder profile is live in the workspace.",
    summaryAccent: false,
  };
}

function buildSuggestedPrompts(resultRows: readonly ResultRow[], directoryMatches: readonly AcceleratorNetworkDirectoryMatch[]) {
  const leadCompany = resultRows[0]?.startupName ?? directoryMatches[0]?.profile.startupName ?? "the cohort";
  return [
    "What changed across the cohort this week?",
    `Summarize ${leadCompany}'s latest submission`,
    "Which founders still need an operator follow-up?",
    "Generate this week's investor update",
    "Show fundraising-related activity from the last 30 days",
  ];
}

function buildActivityGroups(items: readonly OperatorFeedItem[], nowMs: number) {
  return [...items.reduce((map, item) => {
    const label = formatActivityDay(item.at, nowMs);
    const bucket = map.get(label) ?? [];
    bucket.push(item);
    map.set(label, bucket);
    return map;
  }, new Map<string, OperatorFeedItem[]>()).entries()]
    .map(([label, groupItems]) => ({ label, items: groupItems.slice(0, label.startsWith("Today") ? 6 : 4) }))
    .slice(0, 3);
}

function buildStageBreakdown(matches: readonly AcceleratorNetworkDirectoryMatch[]) {
  return [...matches.reduce((map, match) => {
    const label = match.profile.stage?.trim() || "Stage pending";
    map.set(label, (map.get(label) ?? 0) + 1);
    return map;
  }, new Map<string, number>()).entries()].map(([label, count]) => ({ label, count }))
    .sort((left, right) => right.count - left.count);
}

function compareIsoDesc(left: { at?: string | null } | string | null | undefined, right?: { at?: string | null } | string | null) {
  const leftValue = typeof left === "string" || left == null ? left : left.at;
  const rightValue = typeof right === "string" || right == null ? right : right.at;
  return new Date(rightValue ?? 0).getTime() - new Date(leftValue ?? 0).getTime();
}

function compareResultRowsDesc(left: ResultRow, right: ResultRow) {
  return compareIsoDesc(left.latestAt, right.latestAt);
}

function formatActivityDay(value: string | null, nowMs: number) {
  const timeMs = parseTimeMs(value);
  if (timeMs == null) return "Recent";
  const dayDiff = Math.round((startOfUtcDay(nowMs) - startOfUtcDay(timeMs)) / (24 * 60 * 60 * 1000));
  const date = new Date(timeMs);
  if (dayDiff === 0) return `Today · ${date.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: RESULTS_TIMEZONE })}`;
  if (dayDiff === 1) return `Yesterday · ${date.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: RESULTS_TIMEZONE })}`;
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: RESULTS_TIMEZONE,
    weekday: "short",
  });
}

function startOfUtcDay(timeMs: number) {
  const date = new Date(timeMs);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function isWithinLastDays(value: string | null, days: number, nowMs: number) {
  const timeMs = parseTimeMs(value);
  return timeMs != null && nowMs - timeMs <= days * 24 * 60 * 60 * 1000;
}

function isBetweenDays(value: string | null, minDaysAgo: number, maxDaysAgo: number, nowMs: number) {
  const timeMs = parseTimeMs(value);
  if (timeMs == null) return false;
  const diff = nowMs - timeMs;
  return diff > minDaysAgo * 24 * 60 * 60 * 1000 && diff <= maxDaysAgo * 24 * 60 * 60 * 1000;
}

function readActivitySignalLabel(category: OperatorFeedItemCategory) {
  return ({
    campaign_scheduled: "campaign scheduled",
    campaign_sent: "campaign sent",
    cycle_closed: "cycle closed",
    cycle_progress: "cycle progress",
    delivery_failed: "delivery issue",
    profile_updated_from_submission: "profile change",
    request_draft_saved: "draft save",
    request_opened: "request opened",
    submission_received: "submission",
  } satisfies Record<OperatorFeedItemCategory, string>)[category] ?? "activity";
}

function readResultTone(args: {
  latestItem: OperatorFeedItem | null;
  recipientStatus: AcceleratorRequestRecipientStatus;
}): ResultRowTone {
  if (args.latestItem?.category === "delivery_failed") return "failed";
  if (args.latestItem?.category === "submission_received") return "review";
  if (args.latestItem?.category === "profile_updated_from_submission") return "complete";
  return args.recipientStatus === "submitted"
    ? "complete"
    : args.recipientStatus === "opened"
      || args.recipientStatus === "in_progress"
      || args.recipientStatus === "overdue"
      ? "partial"
      : "draft";
}

function readResultStatusDetail(args: {
  latestItem: OperatorFeedItem | null;
  recipientStatus: AcceleratorRequestRecipientStatus;
  status: ResultRowTone;
}) {
  if (args.status === "review") return "Awaiting operator review";
  if (args.status === "complete") return args.latestItem?.detail ?? "Submission synced into the workspace";
  if (args.status === "failed") return args.latestItem?.detail ?? "Needs follow-up";
  if (args.recipientStatus === "overdue") return "Past due";
  if (args.recipientStatus === "opened") return "Opened in the portal";
  if (args.recipientStatus === "in_progress") return args.latestItem?.detail ?? "Draft in progress";
  return args.recipientStatus === "sent" ? "Sent to founder" : "Queued for send";
}

function readResultSummary(args: {
  latestItem: OperatorFeedItem | null;
  portfolioRecord: ResultsPortfolioRecord | null;
  requestTitle: string;
}) {
  if (args.latestItem?.category === "profile_updated_from_submission") return args.latestItem.detail ?? `Profile updated from ${args.requestTitle}`;
  if (args.latestItem?.category === "submission_received") return args.latestItem.detail ?? `Submission received for ${args.requestTitle}`;
  if (args.latestItem?.category === "request_draft_saved") return args.latestItem.detail ?? `Draft saved for ${args.requestTitle}`;
  if (args.latestItem?.category === "delivery_failed") return args.latestItem.detail ?? "Delivery retry needed";
  if (args.portfolioRecord?.headline) return args.portfolioRecord.headline;
  return args.portfolioRecord?.goals[0] ?? `Awaiting updates on ${args.requestTitle}`;
}
