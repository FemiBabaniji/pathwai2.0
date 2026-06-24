import type { WheelEvent as ReactWheelEvent } from "react";
import { summarizeFounderWidgetLabel, type FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import type { FounderContextDraftPreview } from "@/lib/accelerator/founder-context-draft";
import type {
  FounderUpdateTemplate,
} from "@/lib/accelerator/founder-update-templates";
import type {
  FounderQuestionnaireDefinition,
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
  PortfolioFounderRequest,
  PortfolioFounderRequestStatus,
} from "@/lib/accelerator/portfolio";
import type {
  CapturePreviewDirective,
  FounderChangeTimelineItem,
  QuestionnaireDraftStateMap,
} from "./types";

export function buildDefaultVisibilityScope(kind: PortfolioContextSubmissionKind): PortfolioContextVisibilityScope {
  return kind === "context" ? "ai_only" : "publishable_to_portal";
}

export function buildScopeHelper(scope: PortfolioContextVisibilityScope) {
  switch (scope) {
    case "private_to_pathwai":
      return "Only Pathwai will keep this on file. It will not publish to the portal.";
    case "ai_only":
      return "AI can use this for matching and recommendations, but it will not create a founder-visible profile change.";
    default:
      return "Your submission becomes a reviewable founder-facing proposal before anything publishes.";
  }
}

export function buildDocumentTargetHelper(targetWidgetId: FounderEditableWidgetId | "") {
  if (!targetWidgetId) {
    return "Let Pathwai decide which founder surface should absorb the document context.";
  }

  return `Bias the draft toward ${summarizeFounderWidgetLabel(targetWidgetId)}.`;
}

export function buildPlaceholder(
  kind: PortfolioContextSubmissionKind,
  updateTemplate: FounderUpdateTemplate | null,
) {
  switch (kind) {
    case "document":
      return "Paste the key context from the document, what changed, and what Pathwai should pull forward.";
    case "context":
      return "Add the background that should inform matching or profile suggestions without making every detail public.";
    case "update":
      return updateTemplate?.scaffold ?? "Choose a structured update template or share the milestone, traction, ask, or shift that Faizah should know right now.";
    default:
      return "Write your response...";
  }
}

export function buildHelper(
  kind: PortfolioContextSubmissionKind,
  updateTemplate: FounderUpdateTemplate | null,
) {
  switch (kind) {
    case "document":
      return "Upload a file or add a link, then choose which founder widget the AI should update from it.";
    case "context":
      return "Use this for nuance, backstory, and context that should guide the proposal.";
    case "update":
      return updateTemplate?.description ?? "Use this for timely founder updates that should improve the live portal and matchmaking.";
    default:
      return "Use this for direct founder-facing copy, positioning, or networking asks.";
  }
}

export function buildCaptureLead(kind: Extract<PortfolioContextSubmissionKind, "text" | "context">) {
  return kind === "context"
    ? "Drop the background note first. You can decide how Pathwai should use it after."
    : "Write the note first. You can decide how Pathwai should use it after.";
}

export function buildCapturePlaceholder(kind: Extract<PortfolioContextSubmissionKind, "text" | "context">) {
  return kind === "context"
    ? "Write the background Pathwai should keep in mind..."
    : "Write the note you want Pathwai to understand...";
}

export function buildDigestLead(kind: Extract<PortfolioContextSubmissionKind, "text" | "context">) {
  return kind === "context"
    ? "Pathwai is digesting the background."
    : "Pathwai is digesting the note.";
}

export function buildRefineLead(kind: Extract<PortfolioContextSubmissionKind, "text" | "context">) {
  return kind === "context"
    ? "Pathwai has the background. Decide how it should be used now."
    : "Pathwai has the note. Decide how it should be used now.";
}

export function buildFinalizeActionLabel(scope: PortfolioContextVisibilityScope) {
  return scope === "publishable_to_portal" ? "Continue to review" : "Save note";
}

export function buildCaptureConfidenceLabel(confidence: number | null) {
  if (typeof confidence !== "number" || Number.isNaN(confidence)) return null;
  if (confidence >= 0.82) return "High confidence";
  if (confidence >= 0.68) return "Good confidence";
  return "Working confidence";
}

export function buildChangeFieldLabel(canonicalPath: string) {
  const segment = canonicalPath.split(".").filter(Boolean).pop() ?? canonicalPath;
  const spaced = segment
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .trim();
  return spaced.length > 0
    ? `${spaced.slice(0, 1).toUpperCase()}${spaced.slice(1)}`
    : canonicalPath;
}

export function buildTitle(kind: PortfolioContextSubmissionKind) {
  switch (kind) {
    case "document":
      return "Document";
    case "context":
      return "Context";
    case "update":
      return "Update";
    default:
      return "Text";
  }
}

export function buildPanelQueryRemoved(searchParams: { toString(): string }) {
  const nextSearch = new URLSearchParams(searchParams.toString());
  nextSearch.delete("panel");
  nextSearch.delete("requestCampaignId");
  nextSearch.delete("requestId");
  return nextSearch.size > 0 ? `?${nextSearch.toString()}` : "";
}

export function buildQuestionnaireAnswerDraft(request: PortfolioFounderRequest | null) {
  const answers = request?.latestQuestionnaireDraft?.answers
    ?? request?.latestQuestionnaireResponse?.answers
    ?? {};
  return Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, value])) as Record<string, unknown>;
}

export function areQuestionnaireAnswerMapsEqual(left: Record<string, unknown>, right: Record<string, unknown>) {
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  if (leftKeys.length !== rightKeys.length) return false;

  return leftKeys.every((key, index) => {
    if (key !== rightKeys[index]) return false;
    const leftValue = left[key];
    const rightValue = right[key];
    if (Array.isArray(leftValue) || Array.isArray(rightValue)) {
      return JSON.stringify(Array.isArray(leftValue) ? leftValue : null) === JSON.stringify(Array.isArray(rightValue) ? rightValue : null);
    }
    return leftValue === rightValue;
  });
}

export function areQuestionnaireDraftStateMapsEqual(
  left: QuestionnaireDraftStateMap,
  right: QuestionnaireDraftStateMap,
) {
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  if (leftKeys.length !== rightKeys.length) return false;

  return leftKeys.every((key, index) => (
    key === rightKeys[index]
    && left[key]?.updatedAt === right[key]?.updatedAt
    && areQuestionnaireAnswerMapsEqual(left[key]?.answers ?? {}, right[key]?.answers ?? {})
  ));
}

export function hasQuestionnaireAnswer(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (value && typeof value === "object") {
    const record = value as {
      fileRef?: string | null;
      requestTitle?: string | null;
      answers?: Record<string, unknown>;
    };
    return Boolean(record.fileRef)
      || Boolean(record.requestTitle)
      || Object.values(record.answers ?? {}).some((entry) => hasQuestionnaireAnswer(entry));
  }

  return false;
}

export function readQuestionnaireStringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function readQuestionnaireMultiValue(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

export function countAnsweredQuestionnaireFields(args: {
  questionnaire: NonNullable<PortfolioFounderRequest["questionnaire"]>;
  answers: Record<string, unknown>;
}) {
  return args.questionnaire.sections.flatMap((section) => section.blocks).reduce((count, block) => (
    hasQuestionnaireAnswer(args.answers[block.id]) ? count + 1 : count
  ), 0);
}

export function countQuestionnaireBlocks(questionnaire: FounderQuestionnaireDefinition) {
  return questionnaire.sections.reduce((count, section) => count + section.blocks.length, 0);
}

export function isDocumentRequestQuestionnaire(
  questionnaire: FounderQuestionnaireDefinition | null | undefined,
) {
  if (!questionnaire) return false;
  const sections = Array.isArray(questionnaire.sections) ? questionnaire.sections : [];
  const blocks = sections.flatMap((section) => Array.isArray(section.blocks) ? section.blocks : []);
  return blocks.length > 0 && blocks.every((block) => block.kind === "upload");
}

export function countRequiredQuestionnaireBlocksRemaining(args: {
  questionnaire: FounderQuestionnaireDefinition;
  answers: Record<string, unknown>;
}) {
  return args.questionnaire.sections.flatMap((section) => section.blocks).filter((block) => {
    const required = block.kind === "question" ? block.field.required : block.required;
    return required && !hasQuestionnaireAnswer(args.answers[block.id]);
  }).length;
}

export function canSubmitQuestionnaire(args: {
  questionnaire: FounderQuestionnaireDefinition;
  answers: Record<string, unknown>;
}): boolean {
  return args.questionnaire.sections.flatMap((section) => section.blocks).every((block) => {
    const required = block.kind === "question" ? block.field.required : block.required;
    return !required || hasQuestionnaireAnswer(args.answers[block.id]);
  });
}

export function formatQuestionnaireSubmissionDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const datePart = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Toronto",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Toronto",
  }).format(date);
  return `${datePart} · ${timePart} ET`;
}

export function buildRequestStatusLabel(status: PortfolioFounderRequestStatus) {
  switch (status) {
    case "requested":
      return "Requested";
    case "due":
      return "Due";
    case "submitted":
      return "Submitted";
    case "review_needed":
      return "Review needed";
    default:
      return "Done";
  }
}

export function buildRequestStatusStyles(status: PortfolioFounderRequestStatus) {
  switch (status) {
    case "due":
      return {
        background: "#FFF1DF",
        color: "#9B5A00",
      };
    case "submitted":
      return {
        background: "#EEF3FF",
        color: "#3156D3",
      };
    case "review_needed":
      return {
        background: "#F6E9FF",
        color: "#8E44D8",
      };
    case "done":
      return {
        background: "#EAF7F0",
        color: "#147A46",
      };
    default:
      return {
        background: "#F3EFE9",
        color: "#6E6A64",
      };
  }
}

export function formatRequestDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function buildRequestMeta(request: PortfolioFounderRequest) {
  const parts = [
    request.targetWidgetId ? summarizeFounderWidgetLabel(request.targetWidgetId) : null,
    request.dueAt ? `Due ${formatRequestDate(request.dueAt)}` : null,
  ].filter((value): value is string => Boolean(value));

  return parts.join(" · ");
}

export function isPassivePortalNotification(request: PortfolioFounderRequest) {
  return request.purpose === "portal_ready" && request.status === "done";
}

export function buildRequestActionLabel(request: PortfolioFounderRequest) {
  if (isPassivePortalNotification(request)) {
    return null;
  }

  if (request.status === "review_needed") {
    return "Review now";
  }

  if (request.questionnaire && request.status === "done") {
    return "Review answers";
  }

  if (request.status === "submitted" || request.status === "done") {
    return "Add follow-up";
  }

  return "Respond";
}

export function buildRequestStatusDot(status: PortfolioFounderRequestStatus) {
  switch (status) {
    case "due":
      return "#F0A020";
    case "submitted":
      return "#4C8BF5";
    case "review_needed":
      return "#9B5DE5";
    case "done":
      return "#1DBA66";
    default:
      return "#8A847C";
  }
}

export function buildTimelineStatusLabel(status: FounderChangeTimelineItem["status"]) {
  switch (status) {
    case "submitted":
      return "Submitted";
    case "proposed":
      return "Proposed";
    case "edited":
      return "Edited";
    case "confirmed":
      return "Confirmed";
    case "rejected":
      return "Rejected";
    case "reverted":
      return "Reverted";
    default:
      return "Updated";
  }
}

export function buildTimelineStatusStyles(status: FounderChangeTimelineItem["status"]) {
  switch (status) {
    case "submitted":
      return {
        background: "#EEF3FF",
        color: "#3156D3",
      };
    case "proposed":
      return {
        background: "#F6E9FF",
        color: "#8E44D8",
      };
    case "confirmed":
      return {
        background: "#EAF7F0",
        color: "#147A46",
      };
    case "rejected":
      return {
        background: "#FBEAEA",
        color: "#B14A4A",
      };
    case "reverted":
      return {
        background: "#FFF1DF",
        color: "#9B5A00",
      };
    case "edited":
      return {
        background: "#F3EFE9",
        color: "#6E6A64",
      };
    default:
      return {
        background: "#F3EFE9",
        color: "#6E6A64",
      };
  }
}

export function buildTimelineActorLabel(item: FounderChangeTimelineItem) {
  return item.actorLabel;
}

export function formatTimelineDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function truncateTimelineCopy(value: string | null | undefined, max = 140) {
  const input = (value ?? "").trim();
  if (!input) return null;
  if (input.length <= max) return input;
  return `${input.slice(0, max).trimEnd()}...`;
}

export function buildTimelineEvidencePreview(item: FounderChangeTimelineItem) {
  return truncateTimelineCopy(
    item.evidenceExcerpt
      || item.evidenceTitle
      || item.description
      || null,
    160,
  );
}

export function buildTimelineWidgetPreview(labels: readonly string[]) {
  if (labels.length === 0) return null;
  if (labels.length <= 3) return labels.join(" • ");
  return `${labels.slice(0, 3).join(" • ")} +${labels.length - 3}`;
}

export function formatUploadSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function handleComposerWheel(event: ReactWheelEvent<HTMLDivElement>) {
  const container = event.currentTarget;
  let node: HTMLElement | null = event.target instanceof HTMLElement ? event.target : container;

  while (node) {
    const style = window.getComputedStyle(node);
    const canScrollY = /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight;
    const canScrollX = /(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth;

    if (canScrollY || canScrollX) {
      event.preventDefault();
      event.stopPropagation();

      if (canScrollY && event.deltaY !== 0) {
        const maxTop = Math.max(0, node.scrollHeight - node.clientHeight);
        node.scrollTop = Math.max(0, Math.min(maxTop, node.scrollTop + event.deltaY));
      }

      if (canScrollX && event.deltaX !== 0) {
        const maxLeft = Math.max(0, node.scrollWidth - node.clientWidth);
        node.scrollLeft = Math.max(0, Math.min(maxLeft, node.scrollLeft + event.deltaX));
      }

      return;
    }

    if (node === container) {
      return;
    }

    node = node.parentElement;
  }
}

export function resolvePreviewFacts(preview: FounderContextDraftPreview | null) {
  return preview?.extractedFacts ?? [];
}
