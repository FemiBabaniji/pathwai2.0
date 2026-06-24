import type { AskAction } from "./types";
export { buildAskProfileRefreshQuestionnaire } from "./action-native-questionnaire";

export const ASK_DIRECT_REQUEST_TARGET_LIMIT = 12;

function uniqueStrings(values: readonly string[]) {
  return [...new Set(values.filter((value) => typeof value === "string" && value.trim().length > 0))];
}

function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? `${count} ${singular}` : `${count} ${plural ?? `${singular}s`}`;
}

function readScopeLabel(args: {
  scopeLabel?: string | null;
  targetPortalIds: readonly string[];
}) {
  if (typeof args.scopeLabel === "string" && args.scopeLabel.trim().length > 0) {
    return args.scopeLabel.trim();
  }

  return args.targetPortalIds.length === 1
    ? "this founder"
    : pluralize(args.targetPortalIds.length, "founder");
}

function readEntityLabel(value: string | null | undefined, fallback: string) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : fallback;
}

export function buildAskRequestLoopActions(args: {
  targetPortalIds: readonly string[];
  questionText: string;
  scopeLabel?: string | null;
}) : AskAction[] {
  const targetPortalIds = uniqueStrings(args.targetPortalIds);
  if (targetPortalIds.length === 0 || targetPortalIds.length > ASK_DIRECT_REQUEST_TARGET_LIMIT) {
    return [];
  }

  const scopeLabel = readScopeLabel({
    scopeLabel: args.scopeLabel,
    targetPortalIds,
  });
  const singleTarget = targetPortalIds.length === 1;

  return [
    {
      id: `ask-request-loop-email:${targetPortalIds.join(",")}`,
      label: singleTarget
        ? "Send email + portal request"
        : `Send email + portal to ${targetPortalIds.length} founders`,
      invoke: {
        kind: "send_request_loop",
        requestTemplate: "profile_refresh",
        channel: "email",
        targetPortalIds,
        questionText: args.questionText,
        scopeLabel,
      },
      confirmMessage: singleTarget
        ? `Send a founder profile refresh email and portal request to ${scopeLabel}?`
        : `Send founder profile refresh email + portal requests to ${scopeLabel} now?`,
      pendingLabel: singleTarget
        ? "Sending email + portal request..."
        : `Sending ${targetPortalIds.length} requests...`,
      successLabel: singleTarget
        ? "Queued email + portal request"
        : `Queued email + portal requests for ${targetPortalIds.length} founders`,
      tone: "primary",
    },
    {
      id: `ask-request-loop-portal:${targetPortalIds.join(",")}`,
      label: singleTarget
        ? "Create in-portal request"
        : `Create ${targetPortalIds.length} in-portal requests`,
      invoke: {
        kind: "send_request_loop",
        requestTemplate: "profile_refresh",
        channel: "portal",
        targetPortalIds,
        questionText: args.questionText,
        scopeLabel,
      },
      confirmMessage: singleTarget
        ? `Create an in-portal founder profile refresh request for ${scopeLabel}?`
        : `Create in-portal founder profile refresh requests for ${scopeLabel} now?`,
      pendingLabel: singleTarget
        ? "Creating in-portal request..."
        : `Creating ${targetPortalIds.length} in-portal requests...`,
      successLabel: singleTarget
        ? "Queued in-portal request"
        : `Queued in-portal requests for ${targetPortalIds.length} founders`,
      tone: "secondary",
    },
  ];
}

export function buildAskDraftIntroAction(args: {
  sourcePortalId: string;
  targetPortalId: string;
  sourceLabel?: string | null;
  targetLabel?: string | null;
  rationale?: string | null;
  questionText: string;
}) : AskAction | null {
  const sourcePortalId = args.sourcePortalId.trim();
  const targetPortalId = args.targetPortalId.trim();
  if (!sourcePortalId || !targetPortalId || sourcePortalId === targetPortalId) {
    return null;
  }

  const sourceLabel = readEntityLabel(args.sourceLabel, "this founder");
  const targetLabel = readEntityLabel(args.targetLabel, "the matched founder");

  return {
    id: `ask-draft-intro:${sourcePortalId}:${targetPortalId}`,
    label: "Draft intro",
    invoke: {
      kind: "draft_intro",
      sourcePortalId,
      targetPortalId,
      sourceLabel,
      targetLabel,
      rationale: typeof args.rationale === "string" && args.rationale.trim().length > 0
        ? args.rationale.trim()
        : null,
      questionText: args.questionText,
    },
    confirmMessage: `Draft a founder intro between ${sourceLabel} and ${targetLabel}?`,
    pendingLabel: "Drafting intro...",
    successLabel: "Copied intro draft",
    tone: "primary",
  } satisfies AskAction;
}

export function buildAskAssignMentorAction(args: {
  portalId: string;
  mentorId: string;
  mentorName?: string | null;
  founderLabel?: string | null;
  questionText: string;
}) : AskAction | null {
  const portalId = args.portalId.trim();
  const mentorId = args.mentorId.trim();
  if (!portalId || !mentorId) {
    return null;
  }

  const mentorName = readEntityLabel(args.mentorName, "this mentor");
  const founderLabel = readEntityLabel(args.founderLabel, "this founder");

  return {
    id: `ask-assign-mentor:${portalId}:${mentorId}`,
    label: `Assign ${mentorName}`,
    invoke: {
      kind: "assign_mentor",
      portalId,
      mentorId,
      mentorName,
      founderLabel,
      questionText: args.questionText,
    },
    confirmMessage: `Assign ${mentorName} to ${founderLabel}?`,
    pendingLabel: `Assigning ${mentorName}...`,
    successLabel: `Assigned ${mentorName}`,
    tone: "primary",
  } satisfies AskAction;
}
