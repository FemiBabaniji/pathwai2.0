import { describe, expect, it } from "vitest";
import {
  buildDocumentArtifactCleanupWorkflowBlocks,
  buildDocumentStorageMutationCompensation,
  buildAcceleratorDocumentArtifactLineage,
} from "@/lib/accelerator/documents/artifact-lifecycle";
import { buildAcceleratorDocumentBlockStream } from "@/lib/accelerator/portal-block-stream";

describe("accelerator document artifact lifecycle", () => {
  it("names storage, thumbnail, context, chunk, evidence, and portal artifacts", () => {
    const lineage = buildAcceleratorDocumentArtifactLineage({
      tenantId: "tenant-1",
      portalId: "portal-1",
      documentId: "doc-1",
      storagePath: "engagements/portal-1/documents/deck.pdf",
      thumbnailStoragePath: "engagements/portal-1/documents/deck.png",
      contextId: "context-1",
      contentHash: "hash-1",
      recordEvidenceId: "evidence-1",
      portalResourceId: "resource-1",
    });

    expect(lineage.artifacts.map((artifact) => artifact.kind)).toEqual([
      "storage_object",
      "thumbnail",
      "context_row",
      "chunk_rows",
      "record_evidence",
      "portal_resource",
    ]);
    expect(lineage.artifacts.every((artifact) => artifact.materialized)).toBe(true);
    expect(lineage.cleanupOrder).toEqual([
      "portal_resource",
      "record_evidence",
      "chunk_rows",
      "context_row",
      "thumbnail",
      "storage_object",
    ]);
  });

  it("builds cleanup and compensation blocks for materialized upload artifacts", () => {
    const lineage = buildAcceleratorDocumentArtifactLineage({
      tenantId: "tenant-1",
      portalId: "portal-1",
      documentId: "doc-1",
      storagePath: "engagements/portal-1/documents/deck.pdf",
      contextId: "context-1",
      contentHash: "hash-1",
    });
    const cleanupBlocks = buildDocumentArtifactCleanupWorkflowBlocks(lineage);
    const compensation = buildDocumentStorageMutationCompensation({
      lineage,
      failedStep: "portal_mutation",
      reason: "atomic mutation rejected stale revision",
    });

    expect(cleanupBlocks.map((block) => block.artifactKind)).toEqual([
      "portal_resource",
      "record_evidence",
      "chunk_rows",
      "context_row",
      "storage_object",
    ]);
    expect(compensation).toMatchObject({
      schema: "accelerator.document_storage_compensation",
      failedStep: "portal_mutation",
      compensationPolicy: "cleanup_materialized_artifacts_then_mark_portal_stale",
      cleanupBlocks,
    });
  });

  it("attaches artifact lineage to document block streams", () => {
    const lineage = buildAcceleratorDocumentArtifactLineage({
      tenantId: "tenant-1",
      portalId: "portal-1",
      documentId: "doc-1",
      storagePath: "engagements/portal-1/documents/deck.pdf",
      contextId: "context-1",
      contentHash: "hash-1",
    });
    const stream = buildAcceleratorDocumentBlockStream({
      tenantId: "tenant-1",
      portalId: "portal-1",
      action: "uploaded",
      fileName: "deck.pdf",
      fileRef: "/api/t/portal/sora/founder-profile/document-access?path=deck.pdf",
      storagePath: "engagements/portal-1/documents/deck.pdf",
      contentHash: "hash-1",
      contextId: "context-1",
      artifactLineage: lineage,
      generatedAt: "2026-05-16T00:00:00.000Z",
    });

    expect(stream.tokens[0]?.metadata).toMatchObject({
      artifactLineage: lineage,
      artifactKinds: [
        "storage_object",
        "thumbnail",
        "context_row",
        "chunk_rows",
        "record_evidence",
        "portal_resource",
      ],
    });
  });
});
