import type {
  AcceleratorQuestionnaireBlock,
} from "@/lib/accelerator/questionnaire-templates";
import { readQuestionnaireBlockAnswerType } from "@/lib/accelerator/questionnaire-block-metadata";
import { readTemplateBlocks } from "@/lib/accelerator/request-workspace-template-blocks";
import type {
  AcceleratorRequestCycle,
  AcceleratorRequestFounderOption,
  AcceleratorRequestWorkspaceItem,
  BuilderBlock,
  BuilderBlockType,
  BuilderReminder,
  ReferenceCycle,
  ReferenceFounder,
  ReferenceRecipientStatus,
  ReferenceRequest,
  ReferenceRequestDetail,
  ReferenceRequestStats,
  RequestsWorkspacePresentationModel,
} from "./types";
import {
  buildReferenceCompany,
  buildRequestRecipientSummary,
} from "./recipients";
import {
  buildCadenceDetail,
  buildRequestIcon,
} from "./request-summary";
import {
  formatDate,
  formatDateTime,
  formatMonthDay,
  initials,
  readString,
} from "./utils";

function buildCycleState(cycle: AcceleratorRequestCycle) {
  const openCount = cycle.statusCounts.opened + cycle.statusCounts.in_progress + cycle.statusCounts.sent + cycle.statusCounts.not_sent;
  return openCount > 0 ? "in-flight" : "closed";
}

function mapRecipientStatus(status: AcceleratorRequestCycle["recipients"][number]["status"]): ReferenceRecipientStatus {
  switch (status) {
    case "in_progress":
      return "in-progress";
    case "not_sent":
      return "not-sent";
    default:
      return status;
  }
}

function buildReferenceFounder(
  recipient: AcceleratorRequestCycle["recipients"][number],
  index: number,
  cycle: AcceleratorRequestCycle,
): ReferenceFounder {
  return {
    id: recipient.portalId,
    name: recipient.founderName ?? recipient.startupName ?? "Founder",
    venture: recipient.startupName ?? recipient.portalSlug ?? "Founder portal",
    av: initials(recipient.founderName, recipient.startupName),
    avAlt: index % 5,
    status: mapRecipientStatus(recipient.status),
    lastActivity: recipient.lastActivityAt ? formatDateTime(recipient.lastActivityAt) : (cycle.sentAt ? `Sent ${formatMonthDay(cycle.sentAt)}` : "—"),
    reminders: recipient.reminderCount,
    submitted: recipient.submittedAt ? formatDateTime(recipient.submittedAt) : "—",
  };
}

function buildReferenceCycle(cycle: AcceleratorRequestCycle, index: number): ReferenceCycle {
  const state = buildCycleState(cycle);
  const dueAt = cycle.dueAt;
  const remainingDays = dueAt ? Math.ceil((Date.parse(dueAt) - Date.now()) / 86_400_000) : null;
  return {
    id: cycle.cycleKey,
    label: cycle.cycleLabel,
    sub: state === "closed"
      ? `Sent ${formatMonthDay(cycle.sentAt ?? cycle.scheduledAt)} · closed ${formatMonthDay(cycle.dueAt)}`
      : `Sent ${formatMonthDay(cycle.sentAt ?? cycle.scheduledAt)} · due ${formatMonthDay(cycle.dueAt)}`,
    state,
    responded: cycle.submittedCount,
    total: cycle.targetCount,
    mix: {
      submitted: cycle.statusCounts.submitted,
      "in-progress": cycle.statusCounts.in_progress,
      opened: cycle.statusCounts.opened,
      sent: cycle.statusCounts.sent + cycle.statusCounts.not_sent,
      overdue: cycle.statusCounts.overdue,
    },
    current: index === 0 && state === "in-flight",
    windowLabel: state === "closed" ? "Closed" : dueAt ? `Closes ${formatMonthDay(dueAt)}` : "In flight",
    windowMeta: state === "closed"
      ? "Final responses logged"
      : remainingDays === null
        ? "Awaiting responses"
        : remainingDays <= 0
          ? "Due today"
          : `${remainingDays} day${remainingDays === 1 ? "" : "s"} remaining`,
    detailWindowLabel: state === "in-flight" && dueAt ? `Closes ${formatMonthDay(dueAt)}` : null,
  };
}

function buildReferenceRequest(
  request: AcceleratorRequestWorkspaceItem,
  founders: readonly AcceleratorRequestFounderOption[],
): ReferenceRequest {
  const sendTime = readString(request.template.distribution.schedule?.sendTime) ?? "09:00";
  const recipientSummary = buildRequestRecipientSummary(request, founders);
  return {
    id: request.template.questionnaireSlug,
    name: request.template.title,
    desc: request.template.description || "Structured founder request.",
    status: request.template.status === "archived" ? "closed" : request.template.status,
    cadence: request.requestType === "one_time" ? "One-time" : request.cadenceLabel,
    cadenceDetail: buildCadenceDetail(request),
    questionsCt: request.questionCount,
    questionsRequired: request.requiredCount,
    recipientCt: request.recipientCount,
    nextSend: request.nextSendAt ? formatDate(request.nextSendAt) : "—",
    nextSendMeta: request.nextSendAt ? `${sendTime} ET · ${recipientSummary}` : request.template.status === "draft" ? "Not yet active" : recipientSummary,
    icon: buildRequestIcon(request),
    cycles: request.cycles.map(buildReferenceCycle),
  };
}

function mapQuestionBlockToBuilderBlock(
  block: Extract<AcceleratorQuestionnaireBlock, { kind: "question" }>,
  index: number,
): BuilderBlock {
  const question = block.field;
  const answerType = readQuestionnaireBlockAnswerType(block);
  let type: BuilderBlockType = "text";
  if (answerType === "select") type = "select";
  else if (answerType === "multi") type = "multi";
  else if (answerType === "yesno") type = "yesno";
  else if (answerType === "metric") type = "metric";
  else if (answerType === "scale") type = "scale";
  else if (answerType === "date") type = "date";
  else if (answerType === "long-text") type = question.validation?.optionSet === "property" ? "property" : "long-text";

  return {
    id: question.id || `block-${index + 1}`,
    type,
    q: question.label,
    help: question.helpText || "",
    required: question.required,
    field: question.saveTarget.kind === "mapped_field"
      ? question.saveTarget.draftKey
      : question.saveTarget.kind === "custom_questionnaire_field"
        ? question.saveTarget.fieldKey ?? null
        : null,
    options: question.options.length > 0 ? question.options.map((option) => ({ ...option })) : undefined,
    metadata: answerType
      ? {
          ...(block.metadata ?? {}),
          questionType: block.metadata?.questionType ?? "question",
          answerType,
        }
      : block.metadata ?? null,
  };
}

function mapTemplateBlockToBuilderBlock(block: AcceleratorQuestionnaireBlock, index: number): BuilderBlock {
  if (block.kind === "question") return mapQuestionBlockToBuilderBlock(block, index);
  if (block.kind === "upload") {
    return {
      id: block.id,
      type: "file",
      q: block.label,
      help: block.helpText ?? "",
      required: block.required,
      field: block.id,
      metadata: block.metadata ?? null,
    };
  }
  return {
    id: block.id,
    type: "property",
    q: block.title,
    help: block.description ?? "",
    required: block.required,
    field: block.id,
    metadata: block.metadata ?? null,
  };
}

function buildDetailReminders(request: AcceleratorRequestWorkspaceItem): BuilderReminder[] {
  const reminders = request.template.distribution.reminders ?? [];
  if (reminders.length > 0) {
    return reminders.map((reminder) => ({
      id: reminder.id,
      label: reminder.label,
      subject: reminder.subject || "",
      body: reminder.body || "",
      enabled: reminder.enabled,
    }));
  }
  return [
    { id: "r-14d", label: "14 days before", subject: "{{request_name}} is coming up", body: "Hi {{founder_name}}, {{request_name}} is due in 14 days.", enabled: true },
    { id: "r-7d", label: "7 days before", subject: "{{request_name}} is due next week", body: "Hi {{founder_name}}, {{request_name}} is due next week.", enabled: true },
    { id: "r-due", label: "Day of (due date)", subject: "{{request_name}} is due today", body: "Hi {{founder_name}}, {{request_name}} is due today.", enabled: true },
  ];
}

function buildReferenceRequestDetail(request: AcceleratorRequestWorkspaceItem): ReferenceRequestDetail {
  const schedule = request.template.distribution.schedule ?? {
    cadence: request.requestType === "one_time" ? "one_time" : "quarterly",
    intervalValue: request.requestType === "one_time" ? 1 : 3,
    intervalUnit: "months",
    dueDay: 1,
    sendTime: "09:00",
    timezone: "America/Toronto",
    weekdaysOnly: true,
    scheduledAt: null,
  };

  return {
    id: request.template.questionnaireSlug,
    status: request.template.status === "archived" ? "closed" : request.template.status,
    requestType: request.requestType,
    title: request.template.title,
    description: request.template.description || "Structured founder request.",
    cadence: request.requestType === "one_time" ? "one_time" : schedule.cadence,
    repeatEvery: Math.max(1, schedule.intervalValue),
    repeatUnit: schedule.intervalUnit,
    dueDay: Math.max(1, schedule.dueDay ?? 1),
    sendTime: readString(schedule.sendTime) ?? "09:00",
    weekdaysOnly: schedule.weekdaysOnly ?? true,
    launchMode: request.template.distribution.launchMode ?? (request.requestType === "one_time" ? "send_now" : "next_scheduled_cycle"),
    contactTarget: "primary",
    targetPortalIds: [...(request.template.distribution.targetPortalIds ?? [])],
    reminders: buildDetailReminders(request),
    blocks: readTemplateBlocks(request.template).map(mapTemplateBlockToBuilderBlock),
    automationFlags: {
      operatorPreflightReminder: request.template.distribution.automationFlags?.operatorPreflightReminder ?? true,
      deliverabilityAlerts: request.template.distribution.automationFlags?.deliverabilityAlerts ?? true,
      aiResponseSummary: request.template.distribution.automationFlags?.aiResponseSummary ?? true,
    },
  };
}

function buildReferenceStats(requests: readonly AcceleratorRequestWorkspaceItem[]): ReferenceRequestStats {
  const filterCounts = requests.reduce<ReferenceRequestStats["filterCounts"]>((counts, request) => {
    const status = request.template.status === "archived" ? "closed" : request.template.status;
    return {
      ...counts,
      all: counts.all + 1,
      live: counts.live + (status === "live" ? 1 : 0),
      draft: counts.draft + (status === "draft" ? 1 : 0),
      paused: counts.paused,
      closed: counts.closed + (status === "closed" ? 1 : 0),
    };
  }, { all: 0, live: 0, draft: 0, paused: 0, closed: 0 });

  const liveRequests = requests.filter((request) => request.template.status === "live");
  const cadenceOrder = ["quarterly", "monthly", "weekly", "one_time"] as const;
  const cadenceLabels: Record<(typeof cadenceOrder)[number], string> = {
    quarterly: "quarterly",
    monthly: "monthly",
    weekly: "weekly",
    one_time: "one-time",
  };
  const cadenceSummary = cadenceOrder
    .map((cadence) => {
      const count = liveRequests.filter((request) => (
        (request.requestType === "one_time" ? "one_time" : request.template.distribution.schedule?.cadence ?? "quarterly") === cadence
      )).length;
      return count > 0 ? `${count} ${cadenceLabels[cadence]}` : null;
    })
    .filter((entry): entry is string => Boolean(entry))
    .join(" · ");

  const inFlightCycles = requests.flatMap((request) => request.cycles.filter((cycle) => buildCycleState(cycle) === "in-flight"));
  const overdueCount = inFlightCycles.reduce((total, cycle) => total + cycle.statusCounts.overdue, 0);
  const awaitingCount = inFlightCycles.reduce((total, cycle) => total + cycle.statusCounts.not_sent + cycle.statusCounts.sent + cycle.statusCounts.opened + cycle.statusCounts.in_progress + cycle.statusCounts.overdue, 0);
  const responseCycles = requests.flatMap((request) => request.cycles).filter((cycle) => cycle.targetCount > 0);
  const totalTargets = responseCycles.reduce((sum, cycle) => sum + cycle.targetCount, 0);
  const totalSubmitted = responseCycles.reduce((sum, cycle) => sum + cycle.submittedCount, 0);
  const nextRequest = liveRequests
    .filter((request) => Boolean(request.nextSendAt))
    .sort((left, right) => Date.parse(left.nextSendAt ?? "") - Date.parse(right.nextSendAt ?? ""))[0] ?? null;

  return {
    filterCounts,
    activeCount: filterCounts.live,
    activeMeta: cadenceSummary || "No live requests",
    awaitingCount,
    awaitingMeta: awaitingCount > 0 ? `${overdueCount} overdue · ${Math.max(0, awaitingCount - overdueCount)} still in window` : "No active cycles",
    averageRate: totalTargets > 0 ? `${Math.round((totalSubmitted / totalTargets) * 100)}%` : "—",
    averageRateMeta: responseCycles.length > 0 ? `Across ${responseCycles.length} cycle${responseCycles.length === 1 ? "" : "s"}` : "No cycle data yet",
    nextSendDate: nextRequest?.nextSendAt ? formatMonthDay(nextRequest.nextSendAt) : "—",
    nextSendMeta: nextRequest
      ? `${nextRequest.template.title} · ${nextRequest.recipientCount} founder${nextRequest.recipientCount === 1 ? "" : "s"}`
      : "No next send scheduled",
  };
}

function buildCycleFounderMap(requests: readonly AcceleratorRequestWorkspaceItem[]) {
  const entries: Record<string, ReferenceFounder[]> = {};
  for (const request of requests) {
    for (const cycle of request.cycles) {
      entries[cycle.cycleKey] = cycle.recipients.map((recipient, index) => buildReferenceFounder(recipient, index, cycle));
    }
  }
  return entries;
}

export function buildRequestsWorkspacePresentationModel(args: {
  founders: readonly AcceleratorRequestFounderOption[];
  requests: readonly AcceleratorRequestWorkspaceItem[];
}): RequestsWorkspacePresentationModel {
  return {
    cycleFoundersById: buildCycleFounderMap(args.requests),
    mappedCompanies: args.founders.map(buildReferenceCompany),
    mappedRequests: args.requests.map((request) => buildReferenceRequest(request, args.founders)),
    requestDetailsById: Object.fromEntries(args.requests.map((request) => ([request.template.questionnaireSlug, buildReferenceRequestDetail(request)]))),
    requestStats: buildReferenceStats(args.requests),
  };
}
