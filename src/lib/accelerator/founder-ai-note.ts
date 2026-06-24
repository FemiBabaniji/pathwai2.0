import { generateJsonCompletion } from "@/lib/ai/client";
import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import {
  FOUNDER_WIDGET_DRAFT_KEYS,
  summarizeFounderWidgetLabel,
} from "@/lib/accelerator/founder-profile-draft";
import {
  getFounderUpdateTemplate,
  readFounderUpdateTemplateKey,
} from "@/lib/accelerator/founder-update-templates";
import {
  adaptResolvedContextForFounderDocumentClassification,
  getFounderDocumentAiInstructions,
  getFounderDocumentClassificationLabel,
  getFounderDocumentClassificationReference,
  readFounderDocumentClassification,
} from "@/lib/accelerator/founder-document-classification";
import type {
  PortfolioContextSubmission,
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
} from "@/lib/accelerator/portfolio/schema";
import {
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
  isAiEnrichmentWidgetId,
} from "@/lib/accelerator/portfolio/contextualization";
import {
  buildPortfolioSourceMetadata,
  isStoredGatedProvenanceEnabled,
} from "@/lib/accelerator/portfolio/source-policy";
import {
  readPortfolioContextVisibilityScope,
  truncatePortfolioCopy,
} from "@/lib/accelerator/portfolio/schema";
import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import type { ResolvedContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readStringList(value: unknown) {
  return Array.isArray(value)
    ? value.map((entry) => readString(entry)).filter((entry): entry is string => Boolean(entry))
    : [];
}

function toLineList(value: unknown) {
  if (Array.isArray(value)) {
    return value
      .map((entry) => readString(entry))
      .filter((entry): entry is string => Boolean(entry))
      .join("\n");
  }

  return readString(value) ?? "";
}

export const FOUNDER_CONTEXTUALIZATION_KEYS = [
  "founderBio",
  "strengths",
  "growthAreas",
  "startupOneLiner",
  "startupIndustries",
  "startupBusinessModel",
  "openToSelections",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "qualitiesSought",
  "qualitiesContext",
  "personalDevelopmentGoals",
] as const;

export type FounderContextualizationUpdates = Partial<Pick<
  FounderProfileDraft,
  (typeof FOUNDER_CONTEXTUALIZATION_KEYS)[number]
>>;

export type FounderContextualizationPreviewArtifacts = {
  digestSummary: string | null;
  extractedFacts: readonly string[];
  targetWidgetRationale: string | null;
  confidence: number | null;
};

function readUpdateSource(value: Record<string, unknown>) {
  const nested = value.updates;
  return nested && typeof nested === "object" && !Array.isArray(nested)
    ? nested as Record<string, unknown>
    : value;
}

function normalizeAiDraftUpdates(value: Record<string, unknown>): FounderContextualizationUpdates {
  const source = readUpdateSource(value);
  const next: FounderContextualizationUpdates = {};

  if ("founderBio" in source) next.founderBio = readString(source.founderBio) ?? "";
  if ("strengths" in source) next.strengths = toLineList(source.strengths);
  if ("growthAreas" in source) next.growthAreas = toLineList(source.growthAreas);
  if ("startupOneLiner" in source) next.startupOneLiner = readString(source.startupOneLiner) ?? "";
  if ("startupIndustries" in source) next.startupIndustries = toLineList(source.startupIndustries);
  if ("startupBusinessModel" in source) next.startupBusinessModel = readString(source.startupBusinessModel) ?? "";
  if ("openToSelections" in source) next.openToSelections = toLineList(source.openToSelections);
  if ("supportAreas" in source) next.supportAreas = toLineList(source.supportAreas);
  if ("supportQuestions" in source) next.supportQuestions = toLineList(source.supportQuestions);
  if ("mentorExpertise" in source) next.mentorExpertise = toLineList(source.mentorExpertise);
  if ("qualitiesSought" in source) next.qualitiesSought = toLineList(source.qualitiesSought);
  if ("qualitiesContext" in source) next.qualitiesContext = readString(source.qualitiesContext) ?? "";
  if ("personalDevelopmentGoals" in source) next.personalDevelopmentGoals = toLineList(source.personalDevelopmentGoals);

  return next;
}

function normalizeConfidence(value: unknown) {
  const numeric = readNumber(value);
  if (numeric === null) return null;
  if (numeric > 1 && numeric <= 100) {
    return Math.max(0, Math.min(1, numeric / 100));
  }

  return Math.max(0, Math.min(1, numeric));
}

function buildFallbackDigestSummary(args: {
  submission: PortfolioContextSubmission;
  widgetId?: FounderEditableWidgetId | null;
}) {
  const widgetLabel = args.widgetId ? summarizeFounderWidgetLabel(args.widgetId) : null;
  switch (args.submission.kind) {
    case "context":
      return widgetLabel
        ? `Pathwai pulled out background that could sharpen ${widgetLabel.toLowerCase()}.`
        : "Pathwai pulled out the background that could sharpen future matching and profile suggestions.";
    case "update":
      return widgetLabel
        ? `Pathwai turned the update into a proposed change for ${widgetLabel.toLowerCase()}.`
        : "Pathwai turned the update into a proposed founder-facing change.";
    case "document":
      return widgetLabel
        ? `Pathwai pulled document evidence into ${widgetLabel.toLowerCase()}.`
        : "Pathwai pulled the document evidence into a proposed founder-facing update.";
    default:
      return widgetLabel
        ? `Pathwai translated the note into a proposed change for ${widgetLabel.toLowerCase()}.`
        : "Pathwai translated the note into a proposed founder-facing update.";
  }
}

function readPreviewDirective(metadata: Record<string, unknown> | undefined) {
  switch (metadata?.previewDirective) {
    case "tighter":
    case "founder_voice":
    case "traction":
    case "internal":
      return metadata.previewDirective;
    default:
      return null;
  }
}

function buildPreviewDirectiveInstructions(metadata: Record<string, unknown> | undefined) {
  switch (readPreviewDirective(metadata)) {
    case "tighter":
      return "Rewrite for brevity. Prefer tighter, cleaner copy and remove anything non-essential.";
    case "founder_voice":
      return "Preserve more of the founder's original wording and cadence while still improving clarity.";
    case "traction":
      return "Prioritize traction, customer momentum, commercial signal, and forward motion over general background.";
    case "internal":
      return "Treat this as internal reasoning context first. Be conservative about founder-visible copy and emphasize private or AI-only use.";
    default:
      return null;
  }
}

function normalizePreviewArtifacts(args: {
  value: Record<string, unknown>;
  submission: PortfolioContextSubmission;
  widgetId?: FounderEditableWidgetId | null;
}) : FounderContextualizationPreviewArtifacts {
  return {
    digestSummary: readString(args.value.digestSummary)
      ?? buildFallbackDigestSummary({
        submission: args.submission,
        widgetId: args.widgetId ?? null,
      }),
    extractedFacts: readStringList(args.value.extractedFacts).slice(0, 4),
    targetWidgetRationale: readString(args.value.targetWidgetRationale),
    confidence: normalizeConfidence(args.value.confidence),
  };
}

function buildKindInstructions(args: {
  kind: PortfolioContextSubmissionKind;
  visibilityScope: PortfolioContextVisibilityScope;
  submission: PortfolioContextSubmission;
}) {
  if (args.visibilityScope === "ai_only") {
    return "This submission is scoped for AI-only use. Use it as internal context, but do not propose founder-facing or portal-visible profile changes. Return an empty object.";
  }

  const updateTemplate = getFounderUpdateTemplate(
    readFounderUpdateTemplateKey(args.submission.metadata?.updateTemplateKey),
  );
  const documentClassification = readFounderDocumentClassification(args.submission.metadata?.documentClassification);

  switch (args.kind) {
    case "document":
      return documentClassification
        ? `Treat the submission as source material. The document is classified as a ${getFounderDocumentClassificationReference(documentClassification)}. ${getFounderDocumentAiInstructions(documentClassification)} Only propose founder-facing copy when the evidence is specific enough to support it.`
        : "Treat the submission as source material. Only propose founder-facing copy when the evidence is specific enough to support it.";
    case "context":
      return "Treat the submission as reasoning context. Only propose visible founder-facing changes when the input clearly supports them.";
    case "update":
      return updateTemplate
        ? `This founder used the "${updateTemplate.label}" update template. ${updateTemplate.aiInstructions}`
        : "Prefer concrete milestone, traction, positioning, or networking-intent updates that belong in the relevant widgets.";
    default:
      return "Treat the submission as candidate founder-facing copy or structured profile context.";
  }
}

function buildAllowedDraftSubset(draft: FounderProfileDraft) {
  return {
    founderBio: draft.founderBio,
    strengths: draft.strengths,
    growthAreas: draft.growthAreas,
    startupOneLiner: draft.startupOneLiner,
    startupIndustries: draft.startupIndustries,
    startupBusinessModel: draft.startupBusinessModel,
    openToSelections: draft.openToSelections,
    supportAreas: draft.supportAreas,
    supportQuestions: draft.supportQuestions,
    mentorExpertise: draft.mentorExpertise,
    qualitiesSought: draft.qualitiesSought,
    qualitiesContext: draft.qualitiesContext,
    personalDevelopmentGoals: draft.personalDevelopmentGoals,
  };
}

function filterUpdatesToAllowedFields(args: {
  updates: FounderContextualizationUpdates;
  allowedFields: readonly (keyof FounderContextualizationUpdates)[];
}) {
  const next: FounderContextualizationUpdates = {};

  for (const field of args.allowedFields) {
    const value = args.updates[field];
    if (value !== undefined) {
      next[field] = value;
    }
  }

  return next;
}

function buildAllowedFields(widgetId?: FounderEditableWidgetId | null) {
  if (!widgetId || !isAiEnrichmentWidgetId(widgetId)) {
    return [...FOUNDER_CONTEXTUALIZATION_KEYS];
  }

  return FOUNDER_WIDGET_DRAFT_KEYS[widgetId].filter((field) => (
    FOUNDER_CONTEXTUALIZATION_KEYS.includes(field as typeof FOUNDER_CONTEXTUALIZATION_KEYS[number])
  )) as readonly (keyof FounderContextualizationUpdates)[];
}

function buildDraftSubsetForAllowedFields(args: {
  draft: FounderProfileDraft;
  allowedFields: readonly (keyof FounderContextualizationUpdates)[];
}) {
  const fullDraftSubset = buildAllowedDraftSubset(args.draft);
  return args.allowedFields.reduce<FounderContextualizationUpdates>((accumulator, field) => {
    accumulator[field] = fullDraftSubset[field] ?? "";
    return accumulator;
  }, {});
}

function readSubmissionMetadataString(metadata: Record<string, unknown> | undefined, key: string) {
  return readString(metadata?.[key]);
}

function buildRequestMetadata(metadata: Record<string, unknown> | undefined) {
  return {
    requestId: readSubmissionMetadataString(metadata, "requestId"),
    campaignId: readSubmissionMetadataString(metadata, "campaignId"),
    requestPurpose: readSubmissionMetadataString(metadata, "requestPurpose"),
    requestTitle: readSubmissionMetadataString(metadata, "requestTitle"),
    requestEventType: readSubmissionMetadataString(metadata, "requestEventType"),
  };
}

function buildUpdateTemplateMetadata(metadata: Record<string, unknown> | undefined) {
  const updateTemplateKey = readFounderUpdateTemplateKey(metadata?.updateTemplateKey);
  const updateTemplate = getFounderUpdateTemplate(updateTemplateKey);

  return {
    updateTemplateKey,
    updateTemplateLabel: updateTemplate?.label ?? null,
  };
}

function buildDocumentClassificationMetadata(metadata: Record<string, unknown> | undefined) {
  const documentClassification = readFounderDocumentClassification(metadata?.documentClassification);
  return {
    documentClassification,
    documentClassificationLabel: documentClassification
      ? getFounderDocumentClassificationLabel(documentClassification)
      : null,
  };
}

function buildDocumentTitle(args: {
  submission: PortfolioContextSubmission;
  resolvedContext?: {
    title: string | null;
    fileRef: string;
  } | null;
}) {
  const metadata = args.submission.metadata ?? {};
  const resolvedTitle = readString(args.resolvedContext?.title);
  if (resolvedTitle) return resolvedTitle;

  const fileName = readSubmissionMetadataString(metadata, "fileName");
  if (fileName) return fileName;

  const fileRef = readString(args.resolvedContext?.fileRef) ?? readString(args.submission.fileRef);
  if (!fileRef) return null;

  try {
    const parsed = new URL(fileRef);
    const pathname = parsed.pathname.split("/").filter(Boolean).pop();
    return pathname ? decodeURIComponent(pathname) : parsed.hostname;
  } catch {
    return fileRef.split("/").filter(Boolean).pop() ?? fileRef;
  }
}

function buildProposalEvidence(args: {
  submission: PortfolioContextSubmission;
  visibilityScope: PortfolioContextVisibilityScope;
  resolvedContext?: ResolvedContextSource | null;
}) {
  const extractedExcerpt = truncatePortfolioCopy(readString(args.resolvedContext?.extractedText), 220);
  const submissionExcerpt = truncatePortfolioCopy(args.submission.text, 220);
  const { documentClassification, documentClassificationLabel } = buildDocumentClassificationMetadata(args.submission.metadata);

  switch (args.submission.kind) {
    case "document":
      return {
        sourceKind: "document",
        label: "Document evidence",
        title: buildDocumentTitle(args),
        fileRef: readString(args.submission.fileRef),
        excerpt: extractedExcerpt || null,
        supportingNote: submissionExcerpt || null,
        extracted: Boolean(extractedExcerpt),
        resolvedKind: args.resolvedContext?.kind ?? null,
        contentType: args.resolvedContext?.contentType ?? null,
        documentClassification,
        documentClassificationLabel,
        visibilityScope: args.visibilityScope,
      };
    case "context":
      return {
        sourceKind: "context",
        label: "Background context",
        title: null,
        fileRef: readString(args.submission.fileRef),
        excerpt: submissionExcerpt || null,
        supportingNote: null,
        extracted: false,
        resolvedKind: null,
        contentType: null,
        visibilityScope: args.visibilityScope,
      };
    case "update":
      return {
        sourceKind: "update",
        label: "Founder update",
        title: null,
        fileRef: readString(args.submission.fileRef),
        excerpt: submissionExcerpt || null,
        supportingNote: null,
        extracted: false,
        resolvedKind: null,
        contentType: null,
        visibilityScope: args.visibilityScope,
      };
    default:
      return {
        sourceKind: "text",
        label: "Founder note",
        title: null,
        fileRef: readString(args.submission.fileRef),
        excerpt: submissionExcerpt || null,
        supportingNote: null,
        extracted: false,
        resolvedKind: null,
        contentType: null,
        visibilityScope: args.visibilityScope,
      };
  }
}

export function buildFounderContextualizationProposalMetadata(args: {
  submission: PortfolioContextSubmission;
  widgetId?: FounderEditableWidgetId | null;
  resolvedContext?: ResolvedContextSource | null;
  previewArtifacts?: FounderContextualizationPreviewArtifacts | null;
}) {
  const visibilityScope = readPortfolioContextVisibilityScope(args.submission.metadata?.visibilityScope);
  const requiredScopes = readStringList(args.submission.metadata?.requiredScopes);
  const shouldStoreGated = visibilityScope === "private_to_pathwai" || visibilityScope === "ai_only";

  return {
    ...buildPortfolioSourceMetadata({
      source: "ai_enrichment",
      visibilityScope,
      enableStoredGated: shouldStoreGated || isStoredGatedProvenanceEnabled(),
      requiredScopes,
    }),
    gatedReason: readString(args.submission.metadata?.gatedReason)
      ?? readString(args.submission.metadata?.reason)
      ?? null,
    widgetId: args.widgetId ?? null,
    submissionKind: args.submission.kind,
    visibilityScope,
    ...buildRequestMetadata(args.submission.metadata),
    ...buildUpdateTemplateMetadata(args.submission.metadata),
    ...buildDocumentClassificationMetadata(args.submission.metadata),
    digestSummary: args.previewArtifacts?.digestSummary ?? null,
    extractedFacts: args.previewArtifacts?.extractedFacts ?? [],
    targetWidgetRationale: args.previewArtifacts?.targetWidgetRationale ?? null,
    confidence: args.previewArtifacts?.confidence ?? null,
    evidence: buildProposalEvidence({
      submission: args.submission,
      visibilityScope,
      resolvedContext: args.resolvedContext,
    }),
  };
}

export async function generateFounderContextualizationProposal(args: {
  tenantId: string;
  widgetId?: FounderEditableWidgetId | null;
  founderName: string;
  startupName: string;
  submission: PortfolioContextSubmission;
  draft: FounderProfileDraft;
  resolvedContext?: ResolvedContextSource | null;
}) : Promise<{
  completion: {
    provider: string | null;
    model: string | null;
  };
  preview: FounderContextualizationPreviewArtifacts;
  proposal: PortfolioEnrichmentProposal;
  updates: FounderContextualizationUpdates;
}> {
  const allowedFields = buildAllowedFields(args.widgetId);
  const visibilityScope = readPortfolioContextVisibilityScope(args.submission.metadata?.visibilityScope);
  const updateTemplate = getFounderUpdateTemplate(
    readFounderUpdateTemplateKey(args.submission.metadata?.updateTemplateKey),
  );
  const documentClassification = readFounderDocumentClassification(args.submission.metadata?.documentClassification);
  const adaptedResolvedContext = adaptResolvedContextForFounderDocumentClassification({
    classification: documentClassification,
    resolvedContext: args.resolvedContext,
  });
  const result = await generateJsonCompletion<Record<string, unknown>>({
    tenantId: args.tenantId,
    purpose: "founder_profile_contextualization",
    preferredProviders: ["openai", "anthropic"],
    modelByProvider: {
      openai: process.env.OPENAI_PORTAL_ASSISTANT_MODEL || "gpt-4o-mini",
    },
    temperature: 0.2,
    systemPrompt: [
      "You convert founder-submitted context into reviewable portfolio proposals.",
      "Return JSON only.",
      "Use this response shape: {\"digestSummary\": string, \"extractedFacts\": string[], \"targetWidgetRationale\": string, \"confidence\": number, \"updates\": { ...draftFieldUpdates }}.",
      buildKindInstructions({
        kind: args.submission.kind,
        visibilityScope,
        submission: args.submission,
      }),
      buildPreviewDirectiveInstructions(args.submission.metadata ?? undefined),
      "Only propose changes when the submission provides evidence.",
      `Allowed fields for this submission: ${allowedFields.join(", ")}.`,
      "Do not update contact details, startup stage, revenue status, program goals, or other fields outside the allowed list.",
      "For list-like fields, prefer concise arrays of strings.",
      "For text fields, keep them crisp and founder-facing.",
      "If resolvedContext is present, treat it as extracted source material from the referenced document or embed.",
      "If the submission should not change visible truth yet, return an empty object.",
    ].filter(Boolean).join(" "),
    messages: [
      {
        role: "user",
        trust: "trusted",
        content: JSON.stringify({
          widgetId: args.widgetId ?? null,
          founderName: args.founderName,
          startupName: args.startupName,
          submission: {
            kind: args.submission.kind,
            text: args.submission.text ?? null,
            fileRef: args.submission.fileRef ?? null,
            metadata: args.submission.metadata ?? {},
          },
          updateTemplate: updateTemplate
            ? {
                key: updateTemplate.key,
                label: updateTemplate.label,
                description: updateTemplate.description,
                prompts: updateTemplate.prompts,
              }
            : null,
          documentContext: documentClassification
            ? {
                classification: documentClassification,
                label: getFounderDocumentClassificationLabel(documentClassification),
                aiInstructions: getFounderDocumentAiInstructions(documentClassification),
              }
            : null,
          resolvedContext: adaptedResolvedContext
            ? {
                fileRef: adaptedResolvedContext.fileRef,
                kind: adaptedResolvedContext.kind,
                contentType: adaptedResolvedContext.contentType,
                title: adaptedResolvedContext.title,
                extractedText: adaptedResolvedContext.extractedText,
              }
            : null,
          currentDraft: buildDraftSubsetForAllowedFields({
            draft: args.draft,
            allowedFields,
          }),
        }),
      },
    ],
    metadata: {
      founderName: args.founderName,
      startupName: args.startupName,
      widgetId: args.widgetId ?? null,
      submissionKind: args.submission.kind,
      visibilityScope,
      updateTemplateKey: updateTemplate?.key ?? null,
      documentClassification: documentClassification ?? null,
    },
  });

  const updates = filterUpdatesToAllowedFields({
    updates: normalizeAiDraftUpdates(result.value),
    allowedFields,
  });
  const preview = normalizePreviewArtifacts({
    value: result.value,
    submission: args.submission,
    widgetId: args.widgetId ?? null,
  });
  const proposal = buildPortfolioEnrichmentProposal({
    portalId: args.submission.portalId,
    submission: args.submission,
    currentDraft: args.draft,
    updates,
    provider: result.provider ?? null,
    model: result.model ?? null,
    metadata: buildFounderContextualizationProposalMetadata({
      submission: args.submission,
      widgetId: args.widgetId ?? null,
      resolvedContext: adaptedResolvedContext,
      previewArtifacts: preview,
    }),
  });

  return {
    completion: {
      provider: result.provider ?? null,
      model: result.model ?? null,
    },
    preview,
    proposal,
    updates,
  };
}

export async function generateFounderAiNoteEnrichment(args: {
  tenantId: string;
  widgetId?: FounderEditableWidgetId | null;
  founderName: string;
  startupName: string;
  note: string;
  draft: FounderProfileDraft;
}) {
  const submission = buildPortfolioContextSubmission({
    portalId: "legacy-ai-note",
    actorId: null,
    actorType: "founder",
    kind: "text",
    widgetId: args.widgetId ?? null,
    text: args.note,
    at: new Date().toISOString(),
  });

  const result = await generateFounderContextualizationProposal({
    tenantId: args.tenantId,
    widgetId: args.widgetId ?? null,
    founderName: args.founderName,
    startupName: args.startupName,
    submission,
    draft: args.draft,
  });

  return {
    completion: result.completion,
    updates: result.updates,
  };
}
