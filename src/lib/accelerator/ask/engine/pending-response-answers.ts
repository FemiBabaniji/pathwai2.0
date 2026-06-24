import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import {
  listPendingFounderResponses,
  listScopedPendingFounderResponses,
} from "@/lib/accelerator/ask/pending-founder-responses";
import type { AskAction, AskAnswerPayload, AskIntentResolution, AskRecordListArtifact } from "../types";
import {
  buildBlocks,
  buildCitation,
  buildConfidence,
  buildFounderHref,
  buildFreshness,
  buildRecordListArtifact,
  emptyActions,
} from "./core";

function formatDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function buildPendingNames(
  pending: ReturnType<typeof listPendingFounderResponses>,
) {
  return pending
    .map((entry) => `${entry.startupName}${entry.founderName ? ` (${entry.founderName})` : ""}`)
    .join("; ");
}

function buildPendingArtifact(args: {
  pending: ReturnType<typeof listPendingFounderResponses>;
  snapshot: OperatorWorkspaceSnapshot;
}): AskRecordListArtifact | null {
  if (args.pending.length === 0) return null;

  const topPending = args.pending.slice(0, 8);
  return buildRecordListArtifact({
    title: "Founders awaiting response",
    meta: "Oldest outstanding request first.",
    rows: topPending.map((entry) => ({
      initials: (entry.startupName.match(/\b\w/g) ?? ["?"]).slice(0, 2).join("").toUpperCase(),
      name: entry.startupName,
      sub: entry.founderName ?? entry.founderEmail ?? "Founder",
      reason: `${entry.requestLabel} · sent ${formatDate(entry.sentAt)}`,
      tag: entry.channel ? `Pending · ${entry.channel}` : "Pending",
      tone: "warning",
      href: buildFounderHref(args.snapshot, entry.portalId),
    })),
    footerLabel: args.pending.length > topPending.length ? `${args.pending.length - topPending.length} more pending` : null,
    footerHref: null,
  });
}

function buildPendingActions(args: {
  pending: ReturnType<typeof listPendingFounderResponses>;
  questionText: string;
  snapshot: OperatorWorkspaceSnapshot;
}): AskAction[] {
  if (args.pending.length === 0) return emptyActions(args.snapshot);

  return [{
    id: "send-response-reminder",
    label: "Send reminder",
    tone: "primary",
    invoke: {
      kind: "send_request_loop",
      requestTemplate: "request_follow_up",
      channel: "email",
      targetPortalIds: args.pending.map((entry) => entry.portalId),
      questionText: args.questionText,
      requestPurpose: args.pending[0]?.purpose ?? "update_request",
      sourceCampaignId: args.pending.length === 1 ? args.pending[0]?.campaignId ?? null : null,
      sourceRequestId: args.pending.length === 1 ? args.pending[0]?.requestId ?? null : null,
      sourceQuestionnaireId: args.pending.length === 1 ? args.pending[0]?.questionnaireId ?? null : null,
      sourceRequestLabel: args.pending.length === 1 ? args.pending[0]?.requestLabel ?? null : null,
      sourceActionUrl: args.pending.length === 1 ? args.pending[0]?.actionUrl ?? null : null,
      scopeLabel: "Founders awaiting response",
    },
    confirmMessage: `Send a reminder to ${args.pending.length} founder${args.pending.length === 1 ? "" : "s"}?`,
    pendingLabel: "Sending reminders...",
    successLabel: "Reminder draft queued",
  }];
}

function buildScopeLabel(resolution: AskIntentResolution) {
  if (resolution.context.startupName) return resolution.context.startupName;
  if (resolution.context.founderName) return resolution.context.founderName;
  if (resolution.context.cohortLabel) return `Cohort ${resolution.context.cohortLabel}`;
  return "all founders";
}

export function buildPendingFounderResponsesAnswer(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}): AskAnswerPayload {
  const pending = listScopedPendingFounderResponses({
    snapshot: args.snapshot,
    founderPortalId: args.resolution.context.founderPortalId,
    cohortLabel: args.resolution.context.cohortLabel,
  });
  const topPending = pending.slice(0, 8);
  const scopeLabel = buildScopeLabel(args.resolution);
  const citations = topPending.map((entry) => buildCitation({
    id: `pending-response:${entry.portalId}`,
    kind: "activity",
    title: entry.startupName,
    summary: `${entry.requestLabel} sent ${formatDate(entry.sentAt)} with no later founder response in the operator snapshot.`,
    href: buildFounderHref(args.snapshot, entry.portalId),
    portalId: entry.portalId,
  }));
  const artifact = buildPendingArtifact({
    pending,
    snapshot: args.snapshot,
  });

  return {
    questionText: args.resolution.queryText,
    intentId: "pending_founder_responses",
    status: pending.length > 0 ? "warning" : "supported",
    title: "Pending founder responses",
    scopeSummary: pending.length > 0
      ? `${pending.length} founder${pending.length === 1 ? "" : "s"} in ${scopeLabel} have a latest request without a later response.`
      : `No pending founder responses detected for ${scopeLabel} from the latest request deliveries.`,
    freshness: buildFreshness({
      generatedAt: args.snapshot.generatedAt,
      records: args.snapshot.records,
    }),
    confidence: buildConfidence({
      label: pending.length > 0 ? "high" : "medium",
      score: pending.length > 0 ? 0.86 : 0.72,
      rationale: "Computed from founder notification deliveries and later questionnaire/context/profile response events in the operator snapshot.",
    }),
    blocks: buildBlocks([
      {
        kind: "paragraph",
        text: pending.length > 0
          ? `${pending.length} founder${pending.length === 1 ? " has" : "s have"} not replied to their latest request yet in ${scopeLabel}: ${buildPendingNames(topPending)}.`
          : `Everyone in ${scopeLabel} with a tracked latest request delivery has a later response event in the current operator snapshot.`,
        citationIds: citations.map((citation) => citation.id),
      },
      {
        kind: "paragraph",
        text: pending.length > 0
          ? "Use this as a follow-up queue: send a reminder, check delivery issues, or open the founder profile before nudging if the request was sensitive."
          : "No reminder queue is needed from the current tracked deliveries.",
      },
    ]),
    executionSteps: [
      { id: "load-snapshot", label: "Loaded operator snapshot activity" },
      { id: "compare-deliveries", label: "Compared latest request deliveries against later founder responses" },
      { id: "rank-pending", label: "Ranked pending founders by oldest outstanding request" },
    ],
    citations,
    artifacts: artifact ? [artifact] : [],
    actions: buildPendingActions({
      pending,
      questionText: args.resolution.queryText,
      snapshot: args.snapshot,
    }),
    generation: {
      mode: "deterministic",
      provider: null,
      model: null,
      auditId: null,
    },
  };
}
