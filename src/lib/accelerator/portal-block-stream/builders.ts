import { buildAcceleratorPortalBlockStreamPacket } from "./core";
import type {
  AcceleratorContextSubmissionBlockStreamArgs,
  AcceleratorDocumentBlockStreamArgs,
  AcceleratorProfileMutationBlockStreamArgs,
  AcceleratorQuestionnaireBlockStreamArgs,
} from "./types";

export function buildAcceleratorQuestionnairePortalBlockStream(
  args: AcceleratorQuestionnaireBlockStreamArgs,
) {
  const streamKind = args.packet.status === "submitted"
    ? "questionnaire_response"
    : args.packet.status === "draft"
      ? "questionnaire_draft"
      : "questionnaire_definition";
  return buildAcceleratorPortalBlockStreamPacket({
    streamId: `questionnaire:${args.packet.questionnaireId}:${args.packet.requestId ?? "definition"}:${args.sourceEventId ?? args.workflowRunId ?? args.packet.generatedAt}:${args.packet.status}`,
    streamKind,
    portalId: args.portalId,
    tenantId: args.tenantId,
    source: args.source ?? "questionnaire",
    sourceEventId: args.sourceEventId ?? args.packet.requestId ?? null,
    workflowRunId: args.workflowRunId ?? null,
    actorId: args.actorId ?? null,
    occurredAt: args.packet.generatedAt,
    primitiveReleaseId: args.primitiveReleaseId ?? null,
    generatedAt: args.packet.generatedAt,
    tokens: args.packet.tokens.map((token) => ({
      kind: token.kind === "request_field" ? "questionnaire_request_field" : "questionnaire_block",
      blockId: token.token,
      label: token.label,
      value: token.answerLabel,
      ref: token.answerRef,
      parentRef: token.parentBlockId ?? null,
      metadata: {
        questionnaireId: args.packet.questionnaireId,
        blockId: token.blockId,
        blockKind: token.kind,
        required: token.required,
      },
    })),
  });
}

export function buildAcceleratorContextSubmissionBlockStream(
  args: AcceleratorContextSubmissionBlockStreamArgs,
) {
  const proposalTokens = (args.proposal?.changes ?? []).map((change) => ({
    kind: "proposal_change" as const,
    blockId: `${args.proposal?.id ?? "proposal"}:${change.canonicalPath || change.draftKey}`,
    label: change.canonicalPath || change.draftKey,
    value: change.proposedValue,
    ref: change.canonicalPath,
    parentRef: args.submission.id,
    metadata: {
      proposalId: args.proposal?.id ?? null,
      draftKey: change.draftKey,
      widgetId: change.widgetId,
      previousValue: change.previousValue,
    },
  }));

  return buildAcceleratorPortalBlockStreamPacket({
    streamId: `context:${args.submission.portalId}:${args.submission.id}:${args.workflowRunId ?? "event"}`,
    streamKind: "context_submission",
    portalId: args.portalId ?? args.submission.portalId,
    tenantId: args.tenantId,
    source: "founder_portal_update",
    sourceEventId: args.submission.id,
    workflowRunId: args.workflowRunId ?? null,
    actorId: args.submission.actorId,
    occurredAt: args.submission.createdAt,
    primitiveReleaseId: args.primitiveReleaseId ?? null,
    generatedAt: args.submission.createdAt,
    tokens: [
      {
        kind: "context_submission",
        blockId: args.submission.id,
        label: args.submission.widgetId ?? args.submission.kind,
        value: args.submission.text ?? args.submission.fileRef ?? null,
        ref: `context.submissions.${args.submission.id}`,
        metadata: {
          kind: args.submission.kind,
          actorType: args.submission.actorType,
          fileRef: args.submission.fileRef ?? null,
        },
      },
      ...proposalTokens,
    ],
  });
}

export function buildAcceleratorProfileMutationBlockStream(
  args: AcceleratorProfileMutationBlockStreamArgs,
) {
  const updateEntries = Object.entries(args.updates)
    .filter(([, value]) => value != null)
    .sort(([left], [right]) => left.localeCompare(right));
  return buildAcceleratorPortalBlockStreamPacket({
    streamId: `profile:${args.portalId}:${args.sourceEventId ?? args.workflowRunId ?? args.generatedAt}:${args.source}`,
    streamKind: "profile_mutation",
    portalId: args.portalId,
    tenantId: args.tenantId,
    source: args.source,
    sourceEventId: args.sourceEventId ?? null,
    workflowRunId: args.workflowRunId ?? null,
    actorId: args.actorId ?? null,
    occurredAt: args.generatedAt,
    primitiveReleaseId: args.primitiveReleaseId ?? null,
    generatedAt: args.generatedAt,
    tokens: updateEntries.map(([key, value], index) => ({
      kind: "profile_patch",
      blockId: key,
      label: args.changedCanonicalPaths[index] ?? key,
      value: typeof value === "string" || typeof value === "number" || typeof value === "boolean"
        ? value
        : JSON.stringify(value),
      ref: args.changedCanonicalPaths[index] ?? key,
      parentRef: args.widgetId,
      metadata: {
        draftKey: key,
        widgetId: args.widgetId,
        summary: args.summary,
      },
    })),
  });
}

export function buildAcceleratorDocumentBlockStream(args: AcceleratorDocumentBlockStreamArgs) {
  return buildAcceleratorPortalBlockStreamPacket({
    streamId: `document:${args.portalId}:${args.action}:${args.sourceEventId ?? args.workflowRunId ?? args.fileRef}`,
    streamKind: args.action === "uploaded" ? "document_ingestion" : "document_removal",
    portalId: args.portalId,
    tenantId: args.tenantId,
    source: "founder_portal_update",
    sourceEventId: args.sourceEventId ?? args.fileRef,
    workflowRunId: args.workflowRunId ?? null,
    actorId: args.actorId ?? null,
    occurredAt: args.generatedAt,
    primitiveReleaseId: args.primitiveReleaseId ?? null,
    generatedAt: args.generatedAt,
    tokens: [{
      kind: "document_asset",
      blockId: args.fileRef,
      label: args.fileName,
      value: args.action,
      ref: args.storagePath ?? args.fileRef,
      metadata: {
        fileRef: args.fileRef,
        storagePath: args.storagePath ?? null,
        documentClassification: args.documentClassification ?? null,
        portalGroup: args.portalGroup ?? null,
        contentType: args.contentType ?? null,
        contentHash: args.contentHash ?? null,
        contextId: args.contextId ?? null,
        artifactLineage: args.artifactLineage ?? null,
        artifactKinds: args.artifactLineage?.artifacts.map((artifact) => artifact.kind) ?? [],
      },
    }],
  });
}
