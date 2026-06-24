import {
  SYSTEM_JOURNEY_CHECKPOINTS,
  type SystemJourneyCheckpoint,
  type SystemJourneyCheckpointEvidence,
} from "./journey-schema";

export type ConnectionEventLike = {
  eventType: string | null | undefined;
  createdAt?: string | null;
};

export function buildEmptyCheckpointCoverage() {
  return Object.fromEntries(
    SYSTEM_JOURNEY_CHECKPOINTS.map((checkpoint) => [checkpoint, false] as const),
  ) as Record<SystemJourneyCheckpoint, boolean>;
}

export function buildCheckpointRecord(
  evidences: readonly SystemJourneyCheckpointEvidence[],
) {
  const coverage = buildEmptyCheckpointCoverage();
  for (const evidence of evidences) {
    coverage[evidence.checkpoint] = evidence.covered;
  }
  return coverage;
}

export function hasConnectionEvent(
  events: readonly ConnectionEventLike[],
  eventTypes: readonly string[],
) {
  return events.some((event) => Boolean(event.eventType && eventTypes.includes(event.eventType)));
}

export function findLatestConnectionEventAt(
  events: readonly ConnectionEventLike[],
  eventTypes: readonly string[],
) {
  return events
    .filter((event) => Boolean(event.eventType && eventTypes.includes(event.eventType)))
    .map((event) => event.createdAt ?? null)
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0] ?? null;
}

export function buildCheckpointEvidence(args: {
  checkpoint: SystemJourneyCheckpoint;
  covered: boolean;
  evidence?: string | null;
}) : SystemJourneyCheckpointEvidence {
  return {
    checkpoint: args.checkpoint,
    covered: args.covered,
    evidence: args.evidence ?? null,
  };
}
