import type { AnalyticsHealthEventRow, ProposalFunnelMetrics } from "./schema";
import { hoursBetween, median, roundPercent, roundTo } from "./utils";

type ProposalTimeline = {
  proposalId: string;
  createdAt: string | null;
  editedAt: string[];
  confirmedAt: string | null;
  rejectedAt: string | null;
  revertedAt: string | null;
};

function buildTimelineMap(events: readonly AnalyticsHealthEventRow[]) {
  const timelines = new Map<string, ProposalTimeline>();

  for (const event of events) {
    if (
      event.eventType !== "founder_ai_enrichment_proposed"
      && event.eventType !== "founder_ai_enrichment_edited"
      && event.eventType !== "founder_ai_enrichment_confirmed"
      && event.eventType !== "founder_ai_enrichment_rejected"
      && event.eventType !== "founder_ai_enrichment_reverted"
    ) {
      continue;
    }

    const proposalId = typeof event.payload.proposalId === "string"
      ? event.payload.proposalId
      : null;
    if (!proposalId) continue;

    const current = timelines.get(proposalId) ?? {
      proposalId,
      createdAt: null,
      editedAt: [],
      confirmedAt: null,
      rejectedAt: null,
      revertedAt: null,
    };

    if (event.eventType === "founder_ai_enrichment_proposed") {
      current.createdAt = current.createdAt ?? event.createdAt;
    } else if (event.eventType === "founder_ai_enrichment_edited" && event.createdAt) {
      current.editedAt.push(event.createdAt);
    } else if (event.eventType === "founder_ai_enrichment_confirmed") {
      current.confirmedAt = current.confirmedAt ?? event.createdAt;
    } else if (event.eventType === "founder_ai_enrichment_rejected") {
      current.rejectedAt = current.rejectedAt ?? event.createdAt;
    } else if (event.eventType === "founder_ai_enrichment_reverted") {
      current.revertedAt = current.revertedAt ?? event.createdAt;
    }

    timelines.set(proposalId, current);
  }

  return timelines;
}

function readDecisionAt(timeline: ProposalTimeline) {
  return timeline.confirmedAt ?? timeline.rejectedAt ?? timeline.revertedAt ?? null;
}

export function buildProposalFunnelMetrics(events: readonly AnalyticsHealthEventRow[]) : ProposalFunnelMetrics {
  const timelines = [...buildTimelineMap(events).values()];
  const terminal = timelines.filter((timeline) => Boolean(readDecisionAt(timeline)));
  const confirmed = terminal.filter((timeline) => Boolean(timeline.confirmedAt));
  const rejected = terminal.filter((timeline) => Boolean(timeline.rejectedAt));
  const reverted = terminal.filter((timeline) => Boolean(timeline.revertedAt));
  const confirmedWithEdit = confirmed.filter((timeline) => (
    timeline.confirmedAt
    && timeline.editedAt.some((editedAt) => editedAt <= timeline.confirmedAt!)
  ));
  const decisionDurations = terminal
    .map((timeline) => {
      const hours = hoursBetween(timeline.createdAt, readDecisionAt(timeline));
      if (hours === null) return null;
      return hours * 60;
    })
    .filter((value): value is number => value !== null);

  return {
    proposalCreatedCount: timelines.filter((timeline) => Boolean(timeline.createdAt)).length,
    proposalConfirmRate: terminal.length > 0 ? roundPercent(confirmed.length / terminal.length) : 0,
    proposalRejectRate: terminal.length > 0 ? roundPercent(rejected.length / terminal.length) : 0,
    proposalRevertRate: terminal.length > 0 ? roundPercent(reverted.length / terminal.length) : 0,
    proposalEditBeforeConfirmRate: confirmed.length > 0 ? roundPercent(confirmedWithEdit.length / confirmed.length) : 0,
    medianTimeToProposalDecisionMinutes: median(decisionDurations) === null
      ? null
      : roundTo(median(decisionDurations)!, 2),
  };
}

