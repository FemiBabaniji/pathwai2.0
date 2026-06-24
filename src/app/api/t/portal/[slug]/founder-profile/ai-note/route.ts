import { NextRequest, NextResponse } from "next/server";
import {
  createFounderContextDraftPreview,
  verifyFounderContextDraftEnvelope,
} from "@/lib/accelerator/founder-context-draft";
import {
  buildFounderContextualizationProposalMetadata,
  generateFounderContextualizationProposal,
} from "@/lib/accelerator/founder-ai-note";
import {
  classifyFounderDocument,
  getFounderDocumentClassificationLabel,
} from "@/lib/accelerator/founder-document-classification";
import {
  type FounderEditableWidgetId,
} from "@/lib/accelerator/founder-profile-draft";
import {
  buildPortfolioEnrichmentProposal,
  buildPortfolioContextSubmission,
  isAiEnrichmentWidgetId,
} from "@/lib/accelerator/portfolio/contextualization";
import {
  buildPortfolioSourceMetadata,
  isStoredGatedProvenanceEnabled,
} from "@/lib/accelerator/portfolio/source-policy";
import {
  readPortfolioContextVisibilityScope,
  type PortfolioContextVisibilityScope,
} from "@/lib/accelerator/portfolio/schema";
import { readPortfolioFieldScopeArray } from "@/lib/accelerator/portfolio/field-scopes";
import { resolveStoredAcceleratorDocumentContextSource } from "@/lib/accelerator/document-context";
import { dispatchFounderContextSubmission } from "@/lib/accelerator/portfolio/dispatch-founder-context-submission";
import { resolvePortfolioContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import { loadTenantRolloutEvaluation } from "@/lib/accelerator/rollout-experiments";
import { getEngagementFileUrl } from "@/lib/engagement/storage";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readWidgetId(value: unknown): FounderEditableWidgetId | null {
  switch (value) {
    case "founder_identity":
    case "metric_strip":
    case "founder_snapshot":
    case "venture_summary":
    case "program_goals":
    case "open_to":
    case "contact":
      return value;
    default:
      return null;
  }
}

function readSubmissionKind(value: unknown) {
  switch (value) {
    case "text":
    case "document":
    case "context":
    case "update":
      return value;
    default:
      return "text";
  }
}

function readSubmissionMode(value: unknown) {
  switch (value) {
    case "preview":
    case "finalize":
      return value;
    default:
      return "submit";
  }
}

function buildFileNameFromRef(fileRef: string | null, fallbackTitle?: string | null) {
  if (fallbackTitle) return fallbackTitle;
  if (!fileRef) return null;

  try {
    const parsed = new URL(fileRef);
    const pathname = parsed.pathname.split("/").filter(Boolean).pop();
    return pathname ? decodeURIComponent(pathname) : parsed.hostname;
  } catch {
    return fileRef.split("/").filter(Boolean).pop() ?? fileRef;
  }
}

function buildAiProposalFailureResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "Failed to create AI proposal";

  if (message === "AI features are disabled for this tenant.") {
    return NextResponse.json(
      { error: "AI contextualization is disabled for this tenant right now." },
      { status: 403 },
    );
  }

  if (message === "Tenant monthly AI budget has been exhausted.") {
    return NextResponse.json(
      { error: "AI contextualization is temporarily unavailable because this tenant has exhausted its AI budget." },
      { status: 429 },
    );
  }

  if (
    message === "No AI provider is configured."
    || message === "All configured AI providers failed."
    || message.includes("API key is not configured")
  ) {
    return NextResponse.json(
      { error: "AI contextualization is temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }

  return NextResponse.json({ error: "Failed to create AI proposal" }, { status: 500 });
}

function buildContextualizationSourceMetadata(args: {
  metadata?: Record<string, unknown>;
  visibilityScope: PortfolioContextVisibilityScope;
}) {
  return buildPortfolioSourceMetadata({
    source: "ai_enrichment",
    visibilityScope: args.visibilityScope,
    enableStoredGated: isStoredGatedProvenanceEnabled(),
    requiredScopes: readPortfolioFieldScopeArray(args.metadata?.requiredScopes),
  });
}

function buildContextualizationSubmissionMetadata(args: {
  metadata?: Record<string, unknown>;
  visibilityScope: PortfolioContextVisibilityScope;
}) {
  return {
    ...(args.metadata ?? {}),
    visibilityScope: args.visibilityScope,
    ...buildContextualizationSourceMetadata(args),
  };
}

function buildContextualizationProposalMetadata(args: {
  metadata?: Record<string, unknown>;
  visibilityScope: PortfolioContextVisibilityScope;
}) {
  const metadata = args.metadata ?? {};
  const evidence = asRecord(metadata.evidence);

  return {
    ...metadata,
    visibilityScope: args.visibilityScope,
    ...buildContextualizationSourceMetadata({
      metadata,
      visibilityScope: args.visibilityScope,
    }),
    ...(Object.keys(evidence).length > 0
      ? {
          evidence: {
            ...evidence,
            visibilityScope: args.visibilityScope,
          },
        }
      : {}),
  };
}

function buildNonPublishableProposal(args: {
  portalId: string;
  submission: Parameters<typeof buildPortfolioEnrichmentProposal>[0]["submission"];
  currentDraft: Parameters<typeof buildPortfolioEnrichmentProposal>[0]["currentDraft"];
  widgetId?: FounderEditableWidgetId | null;
  resolvedContext?: Awaited<ReturnType<typeof resolvePortfolioContextSource>> | null;
  provider?: string | null;
  model?: string | null;
}) {
  return buildPortfolioEnrichmentProposal({
    portalId: args.portalId,
    submission: args.submission,
    currentDraft: args.currentDraft,
    updates: {},
    provider: args.provider ?? null,
    model: args.model ?? null,
    metadata: buildFounderContextualizationProposalMetadata({
      submission: args.submission,
      widgetId: args.widgetId ?? null,
      resolvedContext: args.resolvedContext,
    }),
  });
}

function buildSuggestedVisibilityScope(args: {
  submissionKind: ReturnType<typeof readSubmissionKind>;
  previewDirective: string | null;
}) {
  if (args.previewDirective === "internal") {
    return "ai_only" as const;
  }

  return args.submissionKind === "context"
    ? "ai_only" as const
    : "publishable_to_portal" as const;
}

export async function POST(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const requestedWidgetId = readString(body.widgetId);
  const widgetId = requestedWidgetId ? readWidgetId(requestedWidgetId) : null;
  if (requestedWidgetId && !widgetId) {
    return NextResponse.json({ error: "Unknown widgetId for AI contextualization" }, { status: 400 });
  }

  if (widgetId && !isAiEnrichmentWidgetId(widgetId)) {
    return NextResponse.json({ error: "This widget does not accept AI contextualization proposals" }, { status: 400 });
  }

  const submissionKind = readSubmissionKind(body.kind ?? body.inputKind);
  const mode = readSubmissionMode(body.mode);
  const submissionText = readString(body.text) ?? readString(body.note);
  const fileRef = readString(body.fileRef);
  const submittedMetadata = body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)
    ? body.metadata as Record<string, unknown>
    : {};
  const previewDirective = readString(submittedMetadata.previewDirective);
  const visibilityScope = readPortfolioContextVisibilityScope(
    body.visibilityScope ?? submittedMetadata.visibilityScope,
    submissionKind === "context" ? "ai_only" : "publishable_to_portal",
  );
  const storedGatedPrivateContextEnabled = isStoredGatedProvenanceEnabled()
    && visibilityScope === "private_to_pathwai";
  if (
    mode !== "finalize"
    && (submissionKind === "text" || submissionKind === "context" || submissionKind === "update")
    && !submissionText
  ) {
    return NextResponse.json({ error: "Submission text is required for this contextualization input" }, { status: 400 });
  }

  if (mode !== "finalize" && submissionKind === "document" && !submissionText && !fileRef) {
    return NextResponse.json({ error: "A document submission needs either text context or a file reference" }, { status: 400 });
  }

  if ((mode === "preview" || mode === "finalize") && submissionKind !== "text" && submissionKind !== "context") {
    return NextResponse.json(
      { error: "Only text and context notes use the staged founder composer flow." },
      { status: 400 },
    );
  }

  const sessionResult = await loadFounderPortalEditingSession({
    db,
    slug,
    user,
    token: readString(body.token),
    invite: readString(body.invite),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  });

  if (!sessionResult.ok) {
    return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
  }

  const tenantId = readString(sessionResult.session.context.portal.tenant_id);
  if (!tenantId) {
    return NextResponse.json({ error: "Portal tenant could not be resolved" }, { status: 500 });
  }

  const rollout = await loadTenantRolloutEvaluation({
    db,
    tenantId,
  });
  if (!rollout.features.founder_context_agent.enabled) {
    return NextResponse.json(
      { error: "The founder context agent is not enabled for this tenant." },
      { status: 403 },
    );
  }

  if (!sessionResult.session.canEdit || !sessionResult.session.profile) {
    return NextResponse.json(
      {
        error: sessionResult.session.reason ?? "Only the portal owner account can enrich this profile.",
      },
      { status: 403 },
    );
  }

  const currentProfile = sessionResult.session.profile;
  const startupName = currentProfile.startupName || sessionResult.session.context.portal.name;
  const storagePath = readString(submittedMetadata.storagePath);
  const processingFileRef = storagePath
    ? await getEngagementFileUrl(db, storagePath).catch((error) => {
        console.error("[founder-contextualization-api] failed to sign founder document:", {
          portalSlug: slug,
          portalId: sessionResult.session.context.portal.id,
          storagePath,
          error,
        });
        return null;
      })
    : null;
  const contextFileRef = processingFileRef ?? fileRef;
  const storedContext = fileRef
    ? await resolveStoredAcceleratorDocumentContextSource({
        db,
        portalId: sessionResult.session.context.portal.id,
        fileRef,
      }).catch(() => null)
    : null;
  const resolvedContext = storedContext ?? (contextFileRef
    ? await resolvePortfolioContextSource(contextFileRef).catch((error) => {
        console.error("[founder-contextualization-api] failed to resolve contextual source:", {
          portalSlug: slug,
          portalId: sessionResult.session.context.portal.id,
          fileRef: contextFileRef,
          error,
        });
        return null;
      })
    : null);
  const documentClassification = submissionKind === "document"
    ? classifyFounderDocument({
        fileName: readString(submittedMetadata.fileName) ?? buildFileNameFromRef(fileRef, resolvedContext?.title),
        mimeType: readString(submittedMetadata.contentType) ?? resolvedContext?.contentType ?? null,
        resolvedContext,
      })
    : null;
  const previewVisibilityScope = "publishable_to_portal";
  const submission = buildPortfolioContextSubmission({
    portalId: sessionResult.session.context.portal.id,
    actorId: user.id,
    actorType: "founder",
    kind: submissionKind,
    widgetId,
    text: submissionText,
    fileRef,
    metadata: buildContextualizationSubmissionMetadata({
      metadata: {
      ...submittedMetadata,
      ...(documentClassification
        ? {
            documentClassification,
            documentClassificationLabel: getFounderDocumentClassificationLabel(documentClassification),
          }
        : {}),
      resolvedContext: resolvedContext
        ? {
            kind: resolvedContext.kind,
            contentType: resolvedContext.contentType,
            title: resolvedContext.title,
            extracted: resolvedContext.extractedText.trim().length > 0,
          }
        : null,
      },
      visibilityScope: mode === "preview" ? previewVisibilityScope : visibilityScope,
    }),
  });
  let previewProposal: Awaited<ReturnType<typeof generateFounderContextualizationProposal>>["proposal"];
  let previewCompletion: Awaited<ReturnType<typeof generateFounderContextualizationProposal>>["completion"] | null = null;
  let previewArtifacts: Awaited<ReturnType<typeof generateFounderContextualizationProposal>>["preview"] | null = null;
  const shouldGenerateAiProposal = mode === "preview"
    || visibilityScope === "publishable_to_portal"
    || visibilityScope === "ai_only"
    || storedGatedPrivateContextEnabled;
  if (shouldGenerateAiProposal) {
    let aiResult: Awaited<ReturnType<typeof generateFounderContextualizationProposal>>;
    try {
      aiResult = await generateFounderContextualizationProposal({
        tenantId,
        widgetId,
        founderName: currentProfile.founderName || "Founder",
        startupName,
        submission,
        draft: currentProfile,
        resolvedContext,
      });
    } catch (error) {
      console.error("[founder-contextualization-api] AI generation failed:", {
        portalSlug: slug,
        portalId: sessionResult.session.context.portal.id,
        tenantId,
        widgetId,
        submissionKind,
        visibilityScope,
        error,
      });
      return buildAiProposalFailureResponse(error);
    }

    previewProposal = aiResult.proposal;
    previewCompletion = aiResult.completion;
    previewArtifacts = aiResult.preview;
  } else {
    previewProposal = buildNonPublishableProposal({
      portalId: sessionResult.session.context.portal.id,
      submission,
      currentDraft: currentProfile,
      widgetId: submission.widgetId ?? null,
      resolvedContext,
    });
  }

  if (mode === "preview") {
    try {
      return NextResponse.json(createFounderContextDraftPreview({
        portalId: sessionResult.session.context.portal.id,
        userId: user.id,
        submission,
        proposal: previewProposal,
        digestSummary: previewArtifacts?.digestSummary ?? null,
        extractedFacts: previewArtifacts?.extractedFacts ?? [],
        targetWidgetRationale: previewArtifacts?.targetWidgetRationale ?? null,
        confidence: previewArtifacts?.confidence ?? null,
        suggestedVisibilityScope: buildSuggestedVisibilityScope({
          submissionKind,
          previewDirective,
        }),
      }));
    } catch (error) {
      console.error("[founder-contextualization-api] draft preview error:", error);
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to create draft preview." },
        { status: 500 },
      );
    }
  }

  let finalSubmission = submission;
  let finalProposal = previewProposal;
  if (mode === "finalize") {
    const draftEnvelopeToken = readString(body.draftEnvelopeToken ?? body.draftEnvelope);
    if (!draftEnvelopeToken) {
      return NextResponse.json({ error: "A saved draft is required to finalize this note." }, { status: 400 });
    }

    const verifiedEnvelope = verifyFounderContextDraftEnvelope({
      token: draftEnvelopeToken,
      portalId: sessionResult.session.context.portal.id,
      userId: user.id,
    });
    if (!verifiedEnvelope.ok) {
      return NextResponse.json({ error: verifiedEnvelope.error }, { status: 400 });
    }

    finalSubmission = {
      ...verifiedEnvelope.submission,
      metadata: buildContextualizationSubmissionMetadata({
        metadata: {
          ...(verifiedEnvelope.submission.metadata ?? {}),
          ...submittedMetadata,
        },
        visibilityScope,
      }),
    };

    if (
      visibilityScope === "publishable_to_portal"
      || visibilityScope === "ai_only"
      || storedGatedPrivateContextEnabled
    ) {
      finalProposal = {
        ...verifiedEnvelope.proposal,
        sourceSubmissionId: finalSubmission.id,
        metadata: buildContextualizationProposalMetadata({
          metadata: {
            ...(verifiedEnvelope.proposal.metadata ?? {}),
            requiredScopes: finalSubmission.metadata?.requiredScopes,
          },
          visibilityScope,
        }),
      };
    } else {
      finalProposal = buildNonPublishableProposal({
        portalId: sessionResult.session.context.portal.id,
        submission: finalSubmission,
        currentDraft: currentProfile,
        widgetId: finalSubmission.widgetId ?? null,
        resolvedContext,
        provider: verifiedEnvelope.proposal.provider ?? previewCompletion?.provider ?? null,
        model: verifiedEnvelope.proposal.model ?? previewCompletion?.model ?? null,
      });
    }
  } else if (visibilityScope === "private_to_pathwai" && !storedGatedPrivateContextEnabled) {
    finalProposal = buildNonPublishableProposal({
      portalId: sessionResult.session.context.portal.id,
      submission: finalSubmission,
      currentDraft: currentProfile,
      widgetId: finalSubmission.widgetId ?? null,
      resolvedContext,
      provider: previewCompletion?.provider ?? null,
      model: previewCompletion?.model ?? null,
    });
  }

  let result;
  try {
    result = await dispatchFounderContextSubmission({
      db,
      context: sessionResult.session.context,
      submission: finalSubmission,
      proposal: finalProposal,
      actorId: user.id,
    });
  } catch (error) {
    console.error("[founder-contextualization-api] proposal error:", error);
    return NextResponse.json({ error: "Failed to create AI proposal" }, { status: 500 });
  }

  return NextResponse.json({
    submission: result.submission,
    proposal: result.proposal,
    proposedFields: result.proposal.changes.map((change) => change.draftKey),
  });
}
