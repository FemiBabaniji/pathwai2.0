import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { AskAnswerPayload, AskAnswerScope, AskIntentResolution } from "./types";

function normalize(value: string | null | undefined) {
  return value?.trim().toLowerCase() ?? "";
}

function founderIdsForCohort(snapshot: OperatorWorkspaceSnapshot, cohortLabel: string) {
  const normalizedCohort = normalize(cohortLabel);
  if (!normalizedCohort) return [];

  return snapshot.founderDetails
    .filter((detail) => normalize(detail.record.cohort).includes(normalizedCohort))
    .map((detail) => detail.portalId);
}

export function buildAskAnswerScope(args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}): AskAnswerScope {
  const founderPortalId = args.resolution.context.founderPortalId ?? null;
  if (founderPortalId) {
    return {
      surface: "operator_ask",
      level: "founder",
      label: args.resolution.context.startupName
        ?? args.resolution.context.founderName
        ?? "Selected founder",
      founderPortalIds: [founderPortalId],
      founderPortalId,
      cohortLabel: args.resolution.context.cohortLabel ?? null,
      strictFounderScoped: false,
    };
  }

  const cohortLabel = args.resolution.context.cohortLabel ?? null;
  if (cohortLabel) {
    return {
      surface: "operator_ask",
      level: "cohort",
      label: `Cohort ${cohortLabel}`,
      founderPortalIds: founderIdsForCohort(args.snapshot, cohortLabel),
      founderPortalId: null,
      cohortLabel,
      strictFounderScoped: false,
    };
  }

  return {
    surface: "operator_ask",
    level: "portfolio",
    label: "All founders",
    founderPortalIds: args.snapshot.founderDetails.map((detail) => detail.portalId),
    founderPortalId: null,
    cohortLabel: null,
    strictFounderScoped: false,
  };
}

export function withAskAnswerScope(args: {
  answer: AskAnswerPayload;
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}): AskAnswerPayload {
  return {
    ...args.answer,
    scope: args.answer.scope ?? buildAskAnswerScope({
      snapshot: args.snapshot,
      resolution: args.resolution,
    }),
  };
}
