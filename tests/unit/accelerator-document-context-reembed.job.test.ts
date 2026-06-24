import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const {
  processAcceleratorDocumentContextMock,
  persistDocumentProcessingStateMock,
} = vi.hoisted(() => ({
  processAcceleratorDocumentContextMock: vi.fn(),
  persistDocumentProcessingStateMock: vi.fn().mockResolvedValue(true),
}));

vi.mock("@/lib/accelerator/document-context", () => ({
  processAcceleratorDocumentContext: processAcceleratorDocumentContextMock,
}));

vi.mock("@/jobs/accelerator-document-context-process", () => ({
  persistDocumentProcessingState: persistDocumentProcessingStateMock,
}));

vi.mock("@/lib/ai/embeddings", () => ({
  generateTextEmbedding: vi.fn(),
  resolveOpenAiEmbeddingModel: vi.fn(() => "text-embedding-3-small"),
  resolveOpenAiEmbeddingDimension: vi.fn(() => 1536),
}));

describe("accelerator document context reembed job", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    persistDocumentProcessingStateMock.mockResolvedValue(true);
  });

  it("reprocesses only stale document contexts", async () => {
    processAcceleratorDocumentContextMock.mockResolvedValue({
      contextId: "context-2",
      status: "ready",
      chunkCount: 2,
      contentHash: "hash-2",
      sourceKind: "pdf",
    });

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return {
          data: [
            {
              id: "context-1",
              tenant_id: "tenant-1",
              portal_id: "portal-1",
              file_ref: "https://example.com/current.pdf",
              label: "Current",
              content_type: "application/pdf",
              document_classification: "traction_report",
              portal_group: "reference",
              content_origin: "upload",
              chunk_count: 1,
            },
            {
              id: "context-2",
              tenant_id: "tenant-1",
              portal_id: "portal-1",
              file_ref: "https://example.com/stale.pdf",
              label: "Stale",
              content_type: "application/pdf",
              document_classification: "traction_report",
              portal_group: "reference",
              content_origin: "upload",
              chunk_count: 1,
            },
          ],
          error: null,
        };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "select") {
        const contextId = state.filters.find((filter) => filter.column === "context_id")?.value;
        if (contextId === "context-1") {
          return {
            data: [{
              embedding_model: "text-embedding-3-small",
              embedding_dim: 1536,
              chunk_target_words: 220,
              chunk_overlap_words: 40,
            }],
            error: null,
          };
        }

        if (contextId === "context-2") {
          return {
            data: [{
              embedding_model: "text-embedding-3-large",
              embedding_dim: 3072,
              chunk_target_words: 220,
              chunk_overlap_words: 40,
            }],
            error: null,
          };
        }
      }

      return { data: null, error: null };
    });

    const { acceleratorDocumentContextReembedJob } = await import("@/jobs/accelerator-document-context-reembed");
    const result = await acceleratorDocumentContextReembedJob.handler({
      db: db as never,
      job: {
        id: "job-1",
        jobName: "accelerator.document-context.reembed",
        payload: {
          tenantId: "tenant-1",
          portalId: "portal-1",
          maxDocuments: 10,
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-13T10:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-13T10:00:00.000Z"),
    });

    expect(processAcceleratorDocumentContextMock).toHaveBeenCalledTimes(1);
    expect(processAcceleratorDocumentContextMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/stale.pdf",
      label: "Stale",
    }));
    expect(persistDocumentProcessingStateMock).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({
      batchSize: 10,
      scanned: 2,
      attempted: 1,
      reprocessed: 1,
      failed: 0,
      currentEmbeddingModel: "text-embedding-3-small",
      currentEmbeddingDimension: 1536,
      upToDateContextIds: ["context-1"],
      attemptedContextIds: ["context-2"],
      reprocessedContextIds: ["context-2"],
    });
  });
});
