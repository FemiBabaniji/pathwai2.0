import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import { summarizeFounderWidgetLabel } from "@/lib/accelerator/founder-profile-draft";
import type {
  PortfolioContextSubmission,
  PortfolioContextSubmissionKind,
  PortfolioEnrichmentProposal,
} from "./schema";
import {
  readPortfolioContextVisibilityScope,
  truncatePortfolioCopy,
} from "./schema";
import { PORTFOLIO_WIDGET_DEFINITIONS } from "./widget-definitions";

const AI_ENRICHMENT_WIDGET_IDS = Object.values(PORTFOLIO_WIDGET_DEFINITIONS)
  .filter((definition) => definition.supportsAiEnrichment && definition.editWidgetId)
  .map((definition) => definition.editWidgetId) as FounderEditableWidgetId[];

const AI_ENRICHMENT_WIDGET_ID_SET = new Set<FounderEditableWidgetId>(AI_ENRICHMENT_WIDGET_IDS);
const AI_ENRICHMENT_DRAFT_KEY_SET = new Set<keyof FounderProfileDraft>(
  AI_ENRICHMENT_WIDGET_IDS.flatMap((widgetId) => (
    PORTFOLIO_WIDGET_DEFINITIONS[widgetId].draftKeys as ReadonlyArray<keyof FounderProfileDraft>
  )),
);

export function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

export function normalizeStringValue(value: string | null | undefined) {
  const normalized = value?.trim() ?? "";
  return normalized.length > 0 ? normalized : null;
}

export function draftValueChanged(previousValue: string, nextValue: string) {
  return normalizeStringValue(previousValue) !== normalizeStringValue(nextValue);
}

export function buildProposalSummary(args: {
  widgetIds: readonly FounderEditableWidgetId[];
  changeCount: number;
  kind: PortfolioContextSubmissionKind;
}) {
  if (args.changeCount === 0) {
    return "No safe founder-facing changes were proposed yet.";
  }

  if (args.widgetIds.length === 1) {
    return `${summarizeFounderWidgetLabel(args.widgetIds[0])} proposal ready for review.`;
  }

  if (args.widgetIds.length > 1) {
    return `${args.widgetIds.length} widget updates are ready for review.`;
  }

  if (args.kind === "update") {
    return "Founder update proposal ready for review.";
  }

  return "AI proposal ready for review.";
}

export function buildUpdateActivitySummary(text: string | null | undefined) {
  const summary = truncatePortfolioCopy(normalizeStringValue(text), 96);
  return summary ? `Founder shared update: ${summary}` : null;
}

function buildSubmissionWidgetSuffix(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
}) {
  const widgetId = args.submission.widgetId ?? args.proposal.widgetIds[0] ?? null;
  return widgetId ? ` for ${summarizeFounderWidgetLabel(widgetId)}` : "";
}

export function buildContextSubmissionActivitySummary(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
}) {
  const visibilityScope = readPortfolioContextVisibilityScope(
    args.submission.metadata?.visibilityScope ?? args.proposal.metadata?.visibilityScope,
    args.submission.kind === "context" ? "ai_only" : "publishable_to_portal",
  );
  const widgetSuffix = buildSubmissionWidgetSuffix(args);

  if (visibilityScope === "private_to_pathwai") {
    return `Founder saved private context${widgetSuffix}.`;
  }

  if (visibilityScope === "ai_only") {
    switch (args.submission.kind) {
      case "document":
        return `Founder saved AI-only document context${widgetSuffix}.`;
      case "update":
        return `Founder saved AI-only update${widgetSuffix}.`;
      case "context":
        return `Founder saved AI-only context${widgetSuffix}.`;
      default:
        return `Founder saved AI-only note${widgetSuffix}.`;
    }
  }

  if (args.submission.kind === "update") {
    return buildUpdateActivitySummary(args.submission.text) ?? `Founder shared update${widgetSuffix}.`;
  }

  if (args.submission.kind === "document") {
    const fileName = normalizeStringValue(
      typeof args.submission.metadata?.fileName === "string" ? args.submission.metadata.fileName : null,
    );
    if (fileName) {
      return `Founder shared document${widgetSuffix}: ${fileName}.`;
    }

    const note = truncatePortfolioCopy(normalizeStringValue(args.submission.text), 96);
    return note
      ? `Founder shared document context${widgetSuffix}: ${note}`
      : `Founder shared document${widgetSuffix}.`;
  }

  if (args.submission.kind === "context") {
    const note = truncatePortfolioCopy(normalizeStringValue(args.submission.text), 96);
    return note
      ? `Founder shared context${widgetSuffix}: ${note}`
      : `Founder shared context${widgetSuffix}.`;
  }

  const note = truncatePortfolioCopy(normalizeStringValue(args.submission.text), 96);
  return note
    ? `Founder shared note${widgetSuffix}: ${note}`
    : `Founder shared note${widgetSuffix}.`;
}

export function isAiEnrichmentWidgetId(value: unknown): value is FounderEditableWidgetId {
  return typeof value === "string" && AI_ENRICHMENT_WIDGET_ID_SET.has(value as FounderEditableWidgetId);
}

export function listAiEnrichmentWidgetIds() {
  return [...AI_ENRICHMENT_WIDGET_IDS];
}

export function filterAiEnrichmentDraftUpdates(updates: Partial<FounderProfileDraft>) {
  const next: Partial<FounderProfileDraft> = {};

  for (const [key, value] of Object.entries(updates) as Array<[keyof FounderProfileDraft, FounderProfileDraft[keyof FounderProfileDraft] | undefined]>) {
    if (!AI_ENRICHMENT_DRAFT_KEY_SET.has(key) || typeof value !== "string") continue;
    Object.assign(next, { [key]: value });
  }

  return next;
}

export function resolveProposalWidgetIdsForDraftKeys(draftKeys: readonly (keyof FounderProfileDraft)[]) {
  return unique(
    draftKeys.flatMap((draftKey) => (
      AI_ENRICHMENT_WIDGET_IDS.filter((widgetId) => (
        (PORTFOLIO_WIDGET_DEFINITIONS[widgetId].draftKeys as readonly string[]).includes(draftKey)
      ))
    )),
  );
}
