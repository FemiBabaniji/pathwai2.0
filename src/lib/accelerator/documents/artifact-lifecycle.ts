export const ACCELERATOR_DOCUMENT_ARTIFACT_LINEAGE_SCHEMA = "accelerator.document_artifact_lineage";
export const ACCELERATOR_DOCUMENT_ARTIFACT_LINEAGE_VERSION = 1;

export type AcceleratorDocumentArtifactKind =
  | "storage_object"
  | "thumbnail"
  | "context_row"
  | "chunk_rows"
  | "record_evidence"
  | "portal_resource";

export type AcceleratorDocumentArtifact = {
  artifactId: string;
  kind: AcceleratorDocumentArtifactKind;
  ref: string | null;
  parentArtifactId: string | null;
  materialized: boolean;
  cleanupAction: "delete_storage_object" | "delete_database_rows" | "remove_portal_reference" | "none";
  retentionPolicy: "delete_with_document" | "retain_for_audit" | "ephemeral";
};

export type AcceleratorDocumentArtifactLineage = {
  schema: typeof ACCELERATOR_DOCUMENT_ARTIFACT_LINEAGE_SCHEMA;
  version: typeof ACCELERATOR_DOCUMENT_ARTIFACT_LINEAGE_VERSION;
  tenantId: string;
  portalId: string;
  documentId: string;
  contentHash: string | null;
  artifacts: readonly AcceleratorDocumentArtifact[];
  cleanupOrder: readonly AcceleratorDocumentArtifactKind[];
};

const CLEANUP_ORDER: readonly AcceleratorDocumentArtifactKind[] = [
  "portal_resource",
  "record_evidence",
  "chunk_rows",
  "context_row",
  "thumbnail",
  "storage_object",
];

export function buildAcceleratorDocumentArtifactLineage(args: {
  tenantId: string;
  portalId: string;
  documentId: string;
  storagePath?: string | null;
  thumbnailStoragePath?: string | null;
  contextId?: string | null;
  contentHash?: string | null;
  recordEvidenceId?: string | null;
  portalResourceId?: string | null;
}): AcceleratorDocumentArtifactLineage {
  const storageArtifactId = `${args.documentId}:storage_object`;
  const contextArtifactId = `${args.documentId}:context_row`;
  return {
    schema: ACCELERATOR_DOCUMENT_ARTIFACT_LINEAGE_SCHEMA,
    version: ACCELERATOR_DOCUMENT_ARTIFACT_LINEAGE_VERSION,
    tenantId: args.tenantId,
    portalId: args.portalId,
    documentId: args.documentId,
    contentHash: args.contentHash ?? null,
    artifacts: [{
      artifactId: storageArtifactId,
      kind: "storage_object",
      ref: args.storagePath ?? null,
      parentArtifactId: null,
      materialized: Boolean(args.storagePath),
      cleanupAction: "delete_storage_object",
      retentionPolicy: "delete_with_document",
    }, {
      artifactId: `${args.documentId}:thumbnail`,
      kind: "thumbnail",
      ref: args.thumbnailStoragePath ?? null,
      parentArtifactId: storageArtifactId,
      materialized: Boolean(args.thumbnailStoragePath),
      cleanupAction: "delete_storage_object",
      retentionPolicy: "ephemeral",
    }, {
      artifactId: contextArtifactId,
      kind: "context_row",
      ref: args.contextId ?? null,
      parentArtifactId: storageArtifactId,
      materialized: Boolean(args.contextId),
      cleanupAction: "delete_database_rows",
      retentionPolicy: "delete_with_document",
    }, {
      artifactId: `${args.documentId}:chunk_rows`,
      kind: "chunk_rows",
      ref: args.contextId ? `context:${args.contextId}:chunks` : null,
      parentArtifactId: contextArtifactId,
      materialized: Boolean(args.contextId),
      cleanupAction: "delete_database_rows",
      retentionPolicy: "delete_with_document",
    }, {
      artifactId: `${args.documentId}:record_evidence`,
      kind: "record_evidence",
      ref: args.recordEvidenceId ?? args.contentHash ?? null,
      parentArtifactId: contextArtifactId,
      materialized: Boolean(args.recordEvidenceId ?? args.contentHash),
      cleanupAction: "delete_database_rows",
      retentionPolicy: "retain_for_audit",
    }, {
      artifactId: `${args.documentId}:portal_resource`,
      kind: "portal_resource",
      ref: args.portalResourceId ?? args.documentId,
      parentArtifactId: storageArtifactId,
      materialized: true,
      cleanupAction: "remove_portal_reference",
      retentionPolicy: "delete_with_document",
    }],
    cleanupOrder: CLEANUP_ORDER,
  };
}

export function buildDocumentArtifactCleanupWorkflowBlocks(lineage: AcceleratorDocumentArtifactLineage) {
  const byKind = new Map(lineage.artifacts.map((artifact) => [artifact.kind, artifact]));
  return lineage.cleanupOrder
    .map((kind, index) => {
      const artifact = byKind.get(kind);
      if (!artifact?.materialized || artifact.cleanupAction === "none") return null;
      return {
        blockType: "document_artifact.cleanup",
        sequence: index + 1,
        artifactId: artifact.artifactId,
        artifactKind: artifact.kind,
        ref: artifact.ref,
        cleanupAction: artifact.cleanupAction,
        retentionPolicy: artifact.retentionPolicy,
      };
    })
    .filter((block): block is NonNullable<typeof block> => Boolean(block));
}

export function buildDocumentStorageMutationCompensation(args: {
  lineage: AcceleratorDocumentArtifactLineage;
  reason: string;
  failedStep: "portal_mutation" | "context_indexing" | "block_stream_write";
}) {
  return {
    schema: "accelerator.document_storage_compensation",
    version: 1,
    tenantId: args.lineage.tenantId,
    portalId: args.lineage.portalId,
    documentId: args.lineage.documentId,
    failedStep: args.failedStep,
    reason: args.reason,
    compensationPolicy: "cleanup_materialized_artifacts_then_mark_portal_stale",
    cleanupBlocks: buildDocumentArtifactCleanupWorkflowBlocks(args.lineage),
    auditLabels: [
      `tenant:${args.lineage.tenantId}`,
      `portal:${args.lineage.portalId}`,
      `document:${args.lineage.documentId}`,
      `failed_step:${args.failedStep}`,
    ],
  } as const;
}
