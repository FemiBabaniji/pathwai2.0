import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  generateTextEmbeddingMock,
  resolvePortfolioContextSourceMock,
} = vi.hoisted(() => ({
  generateTextEmbeddingMock: vi.fn(),
  resolvePortfolioContextSourceMock: vi.fn(),
}));

vi.mock("@/lib/ai/embeddings", () => ({
  generateTextEmbedding: generateTextEmbeddingMock,
  resolveOpenAiEmbeddingModel: vi.fn(() => "text-embedding-3-small"),
  resolveOpenAiEmbeddingDimension: vi.fn(() => 1536),
}));

vi.mock("@/lib/accelerator/portfolio/resolve-context-source", () => ({
  resolvePortfolioContextSource: resolvePortfolioContextSourceMock,
}));

describe("accelerator document context", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("extracts, chunks, embeds, and stores supported packet-backed documents", async () => {
    let contextRow: Record<string, unknown> | null = null;
    let chunkRows: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "upsert") {
        contextRow = {
          ...(contextRow ?? {}),
          ...(state.values as Record<string, unknown>),
        };
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "delete") {
        chunkRows = [];
        return { data: null, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "insert") {
        chunkRows = Array.isArray(state.values) ? state.values as Array<Record<string, unknown>> : [];
        return { data: chunkRows, error: null };
      }

      return { data: null, error: null };
    });

    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/may-traction-report.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "May traction report",
      extractedText: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
    });
    generateTextEmbeddingMock.mockResolvedValue([0.11, 0.22, 0.33]);

    const { processAcceleratorDocumentContext } = await import("@/lib/accelerator/document-context");
    const result = await processAcceleratorDocumentContext({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/may-traction-report.pdf",
      label: "May traction report",
      contentType: "application/pdf",
      documentClassification: "traction_report",
      portalGroup: "pilot_results",
      contentOrigin: "upload",
      uploadedAt: "2026-04-12T09:15:00.000Z",
      actorType: "user",
    });

    expect(result).toMatchObject({
      status: "ready",
      sourceKind: "pdf",
      chunkCount: 1,
    });
    expect(generateTextEmbeddingMock).toHaveBeenCalledTimes(1);
    expect(contextRow).toMatchObject({
      processing_status: "ready",
      source_kind: "pdf",
      portal_group: "pilot_results",
      content_origin: "upload",
      uploaded_at: "2026-04-12T09:15:00.000Z",
      actor_type: "user",
      chunk_count: 1,
    });
    expect(chunkRows).toHaveLength(1);
    expect(chunkRows[0]).toMatchObject({
      portal_id: "portal-1",
      content_hash: result.contentHash,
      document_classification: "traction_report",
      source_kind: "pdf",
      content_origin: "upload",
      uploaded_at: "2026-04-12T09:15:00.000Z",
      actor_type: "user",
      embedding_model: "text-embedding-3-small",
      embedding_dim: 3,
      chunk_target_words: 220,
      chunk_overlap_words: 40,
    });
    expect(findQuery(db.queries, "accelerator_workflow_runs", "upsert", (query) => (
      (query.values as Record<string, unknown>).workflow_definition_id === "accelerator.workflow.document_context"
      && (query.values as Record<string, unknown>).status === "succeeded"
    ))).toBeDefined();
    expect(findQuery(db.queries, "accelerator_workflow_block_runs", "upsert", (query) => (
      (query.values as Record<string, unknown>).primitive_id === "accelerator.index.document_context"
      && (query.values as Record<string, unknown>).block_type === "document_context.replace_chunks"
    ))).toBeDefined();
  });

  it("redacts sensitive document text before storing chunks and generating embeddings", async () => {
    let contextRow: Record<string, unknown> | null = null;
    let chunkRows: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "upsert") {
        contextRow = {
          ...(contextRow ?? {}),
          ...(state.values as Record<string, unknown>),
        };
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "delete") {
        chunkRows = [];
        return { data: null, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "insert") {
        chunkRows = Array.isArray(state.values) ? state.values as Array<Record<string, unknown>> : [];
        return { data: chunkRows, error: null };
      }

      return { data: null, error: null };
    });

    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/passport.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "Passport",
      extractedText: [
        "Name: John Doe",
        "DOB: 1985-04-12",
        "Passport Number: AB123456",
        "Address: 12 King Street, Toronto, ON",
      ].join("\n"),
    });
    generateTextEmbeddingMock.mockResolvedValue([0.11, 0.22, 0.33]);

    const { processAcceleratorDocumentContext } = await import("@/lib/accelerator/document-context");
    const result = await processAcceleratorDocumentContext({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/passport.pdf",
      label: "Passport",
      contentType: "application/pdf",
      documentClassification: "passport",
      portalGroup: "reference",
      contentOrigin: "upload",
    });

    const embeddedInput = generateTextEmbeddingMock.mock.calls[0]?.[0]?.input;

    expect(result).toMatchObject({
      status: "ready",
      sourceKind: "pdf",
      chunkCount: 1,
    });
    expect(generateTextEmbeddingMock).toHaveBeenCalledTimes(1);
    expect(embeddedInput).toContain("[person redacted]");
    expect(embeddedInput).toContain("[date of birth redacted]");
    expect(embeddedInput).toContain("[passport number redacted]");
    expect(embeddedInput).not.toContain("John Doe");
    expect(embeddedInput).not.toContain("1985-04-12");
    expect(embeddedInput).not.toContain("AB123456");
    expect(contextRow).toMatchObject({
      processing_status: "ready",
      source_kind: "pdf",
      chunk_count: 1,
      extracted_text: expect.stringContaining("[passport number redacted]"),
    });
    const storedContextRow = contextRow as Record<string, unknown> | null;
    expect(String(storedContextRow?.extracted_text ?? "")).not.toContain("John Doe");
    expect(String(storedContextRow?.extracted_text ?? "")).not.toContain("1985-04-12");
    expect(String(storedContextRow?.extracted_text ?? "")).not.toContain("AB123456");
    expect(chunkRows).toHaveLength(1);
    expect(String(chunkRows[0]?.content ?? "")).toContain("[passport number redacted]");
    expect(String(chunkRows[0]?.content ?? "")).not.toContain("John Doe");
    expect(String(chunkRows[0]?.content ?? "")).not.toContain("1985-04-12");
    expect(String(chunkRows[0]?.content ?? "")).not.toContain("AB123456");
  });

  it("skips re-embedding when the extracted content hash is unchanged", async () => {
    const existingHash = "456219a1f401606cb43efb80c516ba1772cf61b42bd5c6c223ca102ed77f65d6";
    let contextRow: Record<string, unknown> | null = {
      id: "context-1",
      tenant_id: "tenant-1",
      portal_id: "portal-1",
      file_ref: "https://example.com/may-traction-report.pdf",
      label: "May traction report",
      content_type: "application/pdf",
      document_classification: "traction_report",
      portal_group: "pilot_results",
      content_origin: "upload",
      source_kind: "pdf",
      extracted_title: "May traction report",
      extracted_text: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
      content_hash: existingHash,
      chunk_count: 2,
      processing_status: "ready",
      processed_at: "2026-05-04T10:00:00.000Z",
      last_error: null,
    };
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "upsert") {
        contextRow = {
          ...(contextRow ?? {}),
          ...(state.values as Record<string, unknown>),
        };
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "select") {
        return {
          data: [
            {
              embedding_model: "text-embedding-3-small",
              embedding_dim: 1536,
              chunk_target_words: 220,
              chunk_overlap_words: 40,
            },
            {
              embedding_model: "text-embedding-3-small",
              embedding_dim: 1536,
              chunk_target_words: 220,
              chunk_overlap_words: 40,
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/may-traction-report.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "May traction report",
      extractedText: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
    });

    const { processAcceleratorDocumentContext } = await import("@/lib/accelerator/document-context");
    const result = await processAcceleratorDocumentContext({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/may-traction-report.pdf",
      label: "May traction report",
      contentType: "application/pdf",
      documentClassification: "traction_report",
      portalGroup: "pilot_results",
      contentOrigin: "upload",
    });

    expect(result).toMatchObject({
      contextId: "context-1",
      status: "ready",
      chunkCount: 2,
      contentHash: existingHash,
    });
    expect(generateTextEmbeddingMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_document_context_chunks", "insert")).toBeUndefined();
  });

  it("reuses an existing ready context when a matching upload content hash is provided", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        const contentHashFilter = state.filters.find((filter) => filter.column === "content_hash");
        if (contentHashFilter?.value === "raw-file-hash") {
          return {
            data: [{
              id: "context-1",
              tenant_id: "tenant-1",
              portal_id: "portal-1",
              file_ref: "https://example.com/original-deck.pdf",
              label: "Original deck",
              content_type: "application/pdf",
              document_classification: "pitch_deck",
              portal_group: "pitch_investor",
              content_origin: "upload",
              source_kind: "pdf",
              extracted_title: "Original deck",
              extracted_text: "Problem Solution Traction Ask",
              content_hash: "raw-file-hash",
              chunk_count: 4,
              processing_status: "ready",
              processed_at: "2026-05-10T10:00:00.000Z",
              last_error: null,
            }],
            error: null,
          };
        }

        return { data: null, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "select") {
        return {
          data: [
            {
              embedding_model: "text-embedding-3-small",
              embedding_dim: 1536,
              chunk_target_words: 220,
              chunk_overlap_words: 40,
            },
            {
              embedding_model: "text-embedding-3-small",
              embedding_dim: 1536,
              chunk_target_words: 220,
              chunk_overlap_words: 40,
            },
            {
              embedding_model: "text-embedding-3-small",
              embedding_dim: 1536,
              chunk_target_words: 220,
              chunk_overlap_words: 40,
            },
            {
              embedding_model: "text-embedding-3-small",
              embedding_dim: 1536,
              chunk_target_words: 220,
              chunk_overlap_words: 40,
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const { processAcceleratorDocumentContext } = await import("@/lib/accelerator/document-context");
    const result = await processAcceleratorDocumentContext({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/reuploaded-deck.pdf",
      label: "Renamed deck",
      contentType: "application/pdf",
      contentHash: "raw-file-hash",
      documentClassification: "pitch_deck",
      portalGroup: "pitch_investor",
      contentOrigin: "upload",
    });

    expect(result).toMatchObject({
      contextId: "context-1",
      status: "ready",
      chunkCount: 4,
      contentHash: "raw-file-hash",
      sourceKind: "pdf",
    });
    expect(generateTextEmbeddingMock).not.toHaveBeenCalled();
    expect(resolvePortfolioContextSourceMock).not.toHaveBeenCalled();
    expect(findQuery(db.queries, "accelerator_document_contexts", "upsert")).toBeUndefined();
    expect(findQuery(db.queries, "accelerator_document_context_chunks", "insert")).toBeUndefined();
  });

  it("keeps the context in processing when the inline latency budget is exceeded", async () => {
    let contextRow: Record<string, unknown> | null = null;
    let chunkRows: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "upsert") {
        contextRow = {
          ...(contextRow ?? {}),
          ...(state.values as Record<string, unknown>),
        };
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "delete") {
        chunkRows = [];
        return { data: null, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "insert") {
        chunkRows = Array.isArray(state.values) ? state.values as Array<Record<string, unknown>> : [];
        return { data: chunkRows, error: null };
      }

      return { data: null, error: null };
    });

    generateTextEmbeddingMock.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
      return [0.11, 0.22, 0.33];
    });

    const {
      isAcceleratorDocumentContextBudgetExceededError,
      processAcceleratorDocumentContext,
    } = await import("@/lib/accelerator/document-context");

    let caughtError: unknown = null;
    try {
      await processAcceleratorDocumentContext({
        db: db as never,
        tenantId: "tenant-1",
        portalId: "portal-1",
        fileRef: "https://example.com/may-traction-report.pdf",
        label: "May traction report",
        contentType: "application/pdf",
        documentClassification: "traction_report",
        portalGroup: "pilot_results",
        contentOrigin: "upload",
        resolvedSource: {
          fileRef: "https://example.com/may-traction-report.pdf",
          kind: "pdf",
          contentType: "application/pdf",
          title: "May traction report",
          extractedText: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
        },
        maxDurationMs: 5,
      });
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(Error);
    expect(isAcceleratorDocumentContextBudgetExceededError(caughtError)).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(contextRow).toMatchObject({
      processing_status: "processing",
      chunk_count: 0,
    });
    expect(chunkRows).toHaveLength(0);
    expect(findQuery(db.queries, "accelerator_document_context_chunks", "insert")).toBeUndefined();
    expect(resolvePortfolioContextSourceMock).not.toHaveBeenCalled();
  });

  it("re-embeds sensitive documents when the stored hash came from the legacy raw text", async () => {
    const rawExtractedText = [
      "Name: John Doe",
      "DOB: 1985-04-12",
      "Passport Number: AB123456",
    ].join("\n");
    const legacyRawHash = createHash("sha256").update(rawExtractedText).digest("hex");
    let contextRow: Record<string, unknown> | null = {
      id: "context-1",
      tenant_id: "tenant-1",
      portal_id: "portal-1",
      file_ref: "https://example.com/passport.pdf",
      label: "Passport",
      content_type: "application/pdf",
      document_classification: "passport",
      portal_group: "reference",
      content_origin: "upload",
      source_kind: "pdf",
      extracted_title: "Passport",
      extracted_text: rawExtractedText,
      content_hash: legacyRawHash,
      chunk_count: 1,
      processing_status: "ready",
      processed_at: "2026-05-04T10:00:00.000Z",
      last_error: null,
    };
    let chunkRows: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "upsert") {
        contextRow = {
          ...(contextRow ?? {}),
          ...(state.values as Record<string, unknown>),
        };
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "delete") {
        chunkRows = [];
        return { data: null, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "insert") {
        chunkRows = Array.isArray(state.values) ? state.values as Array<Record<string, unknown>> : [];
        return { data: chunkRows, error: null };
      }

      return { data: null, error: null };
    });

    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/passport.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "Passport",
      extractedText: rawExtractedText,
    });
    generateTextEmbeddingMock.mockResolvedValue([0.11, 0.22, 0.33]);

    const { processAcceleratorDocumentContext } = await import("@/lib/accelerator/document-context");
    const result = await processAcceleratorDocumentContext({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/passport.pdf",
      label: "Passport",
      contentType: "application/pdf",
      documentClassification: "passport",
      portalGroup: "reference",
      contentOrigin: "upload",
    });

    expect(generateTextEmbeddingMock).toHaveBeenCalledTimes(1);
    expect(result.contentHash).not.toBe(legacyRawHash);
    expect(chunkRows).toHaveLength(1);
    expect(String(chunkRows[0]?.content ?? "")).toContain("[passport number redacted]");
    expect(String(chunkRows[0]?.content ?? "")).not.toContain("AB123456");
  });

  it("re-embeds when the stored embedding model no longer matches the active model", async () => {
    const existingHash = "456219a1f401606cb43efb80c516ba1772cf61b42bd5c6c223ca102ed77f65d6";
    let contextRow: Record<string, unknown> | null = {
      id: "context-1",
      tenant_id: "tenant-1",
      portal_id: "portal-1",
      file_ref: "https://example.com/may-traction-report.pdf",
      label: "May traction report",
      content_type: "application/pdf",
      document_classification: "traction_report",
      portal_group: "pilot_results",
      content_origin: "upload",
      source_kind: "pdf",
      extracted_title: "May traction report",
      extracted_text: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
      content_hash: existingHash,
      chunk_count: 1,
      processing_status: "ready",
      processed_at: "2026-05-04T10:00:00.000Z",
      last_error: null,
    };
    let chunkRows: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "upsert") {
        contextRow = {
          ...(contextRow ?? {}),
          ...(state.values as Record<string, unknown>),
        };
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "select") {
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

      if (state.table === "accelerator_document_context_chunks" && state.action === "delete") {
        chunkRows = [];
        return { data: null, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "insert") {
        chunkRows = Array.isArray(state.values) ? state.values as Array<Record<string, unknown>> : [];
        return { data: chunkRows, error: null };
      }

      return { data: null, error: null };
    });

    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/may-traction-report.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "May traction report",
      extractedText: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
    });
    generateTextEmbeddingMock.mockResolvedValue([0.11, 0.22, 0.33]);

    const { processAcceleratorDocumentContext } = await import("@/lib/accelerator/document-context");
    await processAcceleratorDocumentContext({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/may-traction-report.pdf",
      label: "May traction report",
      contentType: "application/pdf",
      documentClassification: "traction_report",
      portalGroup: "pilot_results",
      contentOrigin: "upload",
    });

    expect(generateTextEmbeddingMock).toHaveBeenCalledTimes(1);
    expect(chunkRows).toHaveLength(1);
    expect(chunkRows[0]).toMatchObject({
      embedding_model: "text-embedding-3-small",
      embedding_dim: 3,
      chunk_target_words: 220,
      chunk_overlap_words: 40,
    });
  });

  it("re-embeds when the stored chunking settings no longer match the active config", async () => {
    const existingHash = "456219a1f401606cb43efb80c516ba1772cf61b42bd5c6c223ca102ed77f65d6";
    let contextRow: Record<string, unknown> | null = {
      id: "context-1",
      tenant_id: "tenant-1",
      portal_id: "portal-1",
      file_ref: "https://example.com/may-traction-report.pdf",
      label: "May traction report",
      content_type: "application/pdf",
      document_classification: "traction_report",
      portal_group: "pilot_results",
      content_origin: "upload",
      source_kind: "pdf",
      extracted_title: "May traction report",
      extracted_text: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
      content_hash: existingHash,
      chunk_count: 1,
      processing_status: "ready",
      processed_at: "2026-05-04T10:00:00.000Z",
      last_error: null,
    };
    let chunkRows: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "upsert") {
        contextRow = {
          ...(contextRow ?? {}),
          ...(state.values as Record<string, unknown>),
        };
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "select") {
        return {
          data: [{
            embedding_model: "text-embedding-3-small",
            embedding_dim: 1536,
            chunk_target_words: 180,
            chunk_overlap_words: 20,
          }],
          error: null,
        };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "delete") {
        chunkRows = [];
        return { data: null, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "insert") {
        chunkRows = Array.isArray(state.values) ? state.values as Array<Record<string, unknown>> : [];
        return { data: chunkRows, error: null };
      }

      return { data: null, error: null };
    });

    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/may-traction-report.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "May traction report",
      extractedText: "ARR reached $220k and retention held at 68% after the latest pilot cohort.",
    });
    generateTextEmbeddingMock.mockResolvedValue([0.11, 0.22, 0.33]);

    const { processAcceleratorDocumentContext } = await import("@/lib/accelerator/document-context");
    await processAcceleratorDocumentContext({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/may-traction-report.pdf",
      label: "May traction report",
      contentType: "application/pdf",
      documentClassification: "traction_report",
      portalGroup: "pilot_results",
      contentOrigin: "upload",
    });

    expect(generateTextEmbeddingMock).toHaveBeenCalledTimes(1);
    expect(chunkRows).toHaveLength(1);
    expect(chunkRows[0]).toMatchObject({
      embedding_model: "text-embedding-3-small",
      embedding_dim: 3,
      chunk_target_words: 220,
      chunk_overlap_words: 40,
    });
  });

  it("marks unsupported documents without attempting embeddings", async () => {
    let contextRow: Record<string, unknown> | null = null;
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "upsert") {
        contextRow = {
          ...(contextRow ?? {}),
          ...(state.values as Record<string, unknown>),
        };
        return { data: contextRow, error: null };
      }

      if (state.table === "accelerator_document_context_chunks" && state.action === "delete") {
        return { data: null, error: null };
      }

      return { data: null, error: null };
    });

    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://example.com/board-update.pptx",
      kind: "unsupported",
      contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      title: "Board update",
      extractedText: "",
    });

    const { processAcceleratorDocumentContext } = await import("@/lib/accelerator/document-context");
    const result = await processAcceleratorDocumentContext({
      db: db as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://example.com/board-update.pptx",
      label: "Board update",
      contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      documentClassification: null,
      portalGroup: "reference",
      contentOrigin: "upload",
    });

    expect(result).toMatchObject({
      status: "unsupported",
      chunkCount: 0,
      sourceKind: "unsupported",
    });
    expect(generateTextEmbeddingMock).not.toHaveBeenCalled();
    expect(contextRow).toMatchObject({
      processing_status: "unsupported",
      source_kind: "unsupported",
      chunk_count: 0,
    });
  });
});
