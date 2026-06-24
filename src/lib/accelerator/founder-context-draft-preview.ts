import {
  summarizeFounderWidgetLabel,
  type FounderEditableWidgetId,
} from "@/lib/accelerator/founder-profile-draft";
import type {
  PortfolioContextSubmission,
  PortfolioContextVisibilityScope,
  PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import {
  readPortfolioContextVisibilityScope,
  truncatePortfolioCopy,
} from "@/lib/accelerator/portfolio/schema";
import { resolvePortfolioProposalEvidence } from "@/lib/accelerator/portfolio/proposal-evidence";

export type FounderContextDraftEnvelope = {
  token: string;
  expiresAt: string;
};

export type FounderContextDraftTargetWidgetCandidate = {
  widgetId: FounderEditableWidgetId;
  label: string;
  role: "primary" | "secondary";
};

export type FounderContextDraftSourceAnchor = {
  label: string;
  title: string | null;
  excerpt: string | null;
  supportingNote: string | null;
  fileRef: string | null;
  extracted: boolean;
  documentClassificationLabel: string | null;
};

export type FounderContextDraftPreview = {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
  draftEnvelope: FounderContextDraftEnvelope;
  digestSummary: string;
  extractedFacts: readonly string[];
  targetWidgetCandidates: readonly FounderContextDraftTargetWidgetCandidate[];
  targetWidgetRationale: string | null;
  sourceAnchors: readonly FounderContextDraftSourceAnchor[];
  confidence: number | null;
  suggestedVisibilityScope: PortfolioContextVisibilityScope;
};

function buildSuggestedVisibilityScope(args: {
  submission: PortfolioContextSubmission;
  explicit?: PortfolioContextVisibilityScope | null;
}) {
  if (args.explicit) return args.explicit;

  return args.submission.kind === "context"
    ? "ai_only"
    : "publishable_to_portal";
}

function buildTargetWidgetCandidates(proposal: PortfolioEnrichmentProposal) {
  return proposal.widgetIds.map((widgetId, index) => ({
    widgetId,
    label: summarizeFounderWidgetLabel(widgetId),
    role: index === 0 ? "primary" : "secondary",
  })) satisfies FounderContextDraftTargetWidgetCandidate[];
}

function buildFallbackExtractedFacts(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
}) {
  if (args.proposal.changes.length > 0) {
    return args.proposal.changes
      .map((change) => truncatePortfolioCopy(change.proposedValue, 120))
      .filter((entry): entry is string => Boolean(entry))
      .slice(0, 4);
  }

  return (args.submission.text ?? "")
    .split(/\n+/)
    .flatMap((segment) => segment.split(/(?<=[.!?])\s+/))
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, 4);
}

function buildFallbackDigestSummary(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
  targetWidgetCandidates: readonly FounderContextDraftTargetWidgetCandidate[];
}) {
  const primaryTarget = args.targetWidgetCandidates[0]?.label ?? null;
  if (args.proposal.metadata && typeof args.proposal.metadata === "object") {
    const raw = (args.proposal.metadata as Record<string, unknown>).digestSummary;
    if (typeof raw === "string" && raw.trim().length > 0) {
      return raw.trim();
    }
  }

  switch (args.submission.kind) {
    case "context":
      return primaryTarget
        ? `Pathwai understood the background and sees the strongest impact on ${primaryTarget.toLowerCase()}.`
        : "Pathwai understood the background and is holding it as context for future matching and profile decisions.";
    case "update":
      return primaryTarget
        ? `Pathwai translated the update into a suggested change for ${primaryTarget.toLowerCase()}.`
        : "Pathwai translated the update into a suggested founder-facing change.";
    default:
      return primaryTarget
        ? `Pathwai translated the note into a suggested change for ${primaryTarget.toLowerCase()}.`
        : "Pathwai translated the note into a suggested founder-facing change.";
  }
}

function buildSourceAnchors(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
}) {
  const evidence = resolvePortfolioProposalEvidence({
    proposal: args.proposal,
    submission: args.submission,
  });

  if (!evidence) return [] satisfies FounderContextDraftSourceAnchor[];

  return [{
    label: evidence.label,
    title: evidence.title,
    excerpt: evidence.excerpt,
    supportingNote: evidence.supportingNote,
    fileRef: evidence.fileRef,
    extracted: evidence.extracted,
    documentClassificationLabel: evidence.documentClassificationLabel,
  }] satisfies FounderContextDraftSourceAnchor[];
}

function buildTargetWidgetRationale(args: {
  proposal: PortfolioEnrichmentProposal;
  targetWidgetCandidates: readonly FounderContextDraftTargetWidgetCandidate[];
}) {
  if (args.proposal.metadata && typeof args.proposal.metadata === "object") {
    const raw = (args.proposal.metadata as Record<string, unknown>).targetWidgetRationale;
    if (typeof raw === "string" && raw.trim().length > 0) {
      return raw.trim();
    }
  }

  const primaryTarget = args.targetWidgetCandidates[0]?.label ?? null;
  if (!primaryTarget) return null;

  return `Pathwai thinks this note most strongly belongs in ${primaryTarget.toLowerCase()} based on the evidence and the type of update it inferred.`;
}

function buildConfidence(args: {
  proposal: PortfolioEnrichmentProposal;
  sourceAnchors: readonly FounderContextDraftSourceAnchor[];
}) {
  if (args.proposal.metadata && typeof args.proposal.metadata === "object") {
    const raw = (args.proposal.metadata as Record<string, unknown>).confidence;
    if (typeof raw === "number" && Number.isFinite(raw)) {
      return Math.max(0, Math.min(1, raw > 1 && raw <= 100 ? raw / 100 : raw));
    }
  }

  if (args.proposal.changes.length === 0) {
    return args.sourceAnchors.length > 0 ? 0.62 : 0.55;
  }

  return args.sourceAnchors.some((anchor) => anchor.extracted) ? 0.86 : 0.74;
}

export function buildFounderContextDraftPreviewFields(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
  digestSummary?: string | null;
  extractedFacts?: readonly string[];
  targetWidgetRationale?: string | null;
  confidence?: number | null;
  suggestedVisibilityScope?: PortfolioContextVisibilityScope | null;
}) {
  const targetWidgetCandidates = buildTargetWidgetCandidates(args.proposal);
  const sourceAnchors = buildSourceAnchors({
    submission: args.submission,
    proposal: args.proposal,
  });
  const fallbackExtractedFacts = buildFallbackExtractedFacts({
    submission: args.submission,
    proposal: args.proposal,
  });
  const extractedFacts = args.extractedFacts?.filter((entry) => entry.trim().length > 0).slice(0, 4) ?? [];
  const suggestedVisibilityScope = buildSuggestedVisibilityScope({
    submission: args.submission,
    explicit: args.suggestedVisibilityScope ?? readPortfolioContextVisibilityScope(args.submission.metadata?.visibilityScope),
  });

  return {
    targetWidgetCandidates,
    sourceAnchors,
    extractedFacts: extractedFacts.length > 0 ? extractedFacts : fallbackExtractedFacts,
    digestSummary: args.digestSummary?.trim() || buildFallbackDigestSummary({
      submission: args.submission,
      proposal: args.proposal,
      targetWidgetCandidates,
    }),
    targetWidgetRationale: args.targetWidgetRationale?.trim() || buildTargetWidgetRationale({
      proposal: args.proposal,
      targetWidgetCandidates,
    }),
    confidence: args.confidence ?? buildConfidence({
      proposal: args.proposal,
      sourceAnchors,
    }),
    suggestedVisibilityScope,
  };
}
