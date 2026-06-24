import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findRpcCall } from "../helpers/supabase";

const { generateTextEmbeddingMock } = vi.hoisted(() => ({
  generateTextEmbeddingMock: vi.fn(),
}));

vi.mock("@/lib/ai/embeddings", () => ({
  generateTextEmbedding: generateTextEmbeddingMock,
  resolveOpenAiEmbeddingModel: vi.fn(() => "text-embedding-3-small"),
  resolveOpenAiEmbeddingDimension: vi.fn(() => 1536),
}));

describe("accelerator document context search", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("filters chunk matches to the active embedding and chunking config", async () => {
    generateTextEmbeddingMock.mockResolvedValue([0.11, 0.22, 0.33]);
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: [], error: null }),
    );

    const { searchAcceleratorDocumentContextChunks } = await import("@/lib/accelerator/document-context");
    const matches = await searchAcceleratorDocumentContextChunks({
      db: db as never,
      includePortalWide: true,
      portalId: "portal-1",
      query: "What did the latest traction report say?",
      matchCount: 4,
    });

    expect(matches).toEqual([]);
    expect(generateTextEmbeddingMock).toHaveBeenCalledWith({
      input: "What did the latest traction report say?",
      model: "text-embedding-3-small",
    });

    const rpcCall = findRpcCall(
      db.rpcCalls,
      "accelerator_match_document_context_chunks",
    );

    expect(rpcCall?.args).toMatchObject({
      p_portal_id: "portal-1",
      p_match_count: 4,
      p_embedding_model: "text-embedding-3-small",
      p_embedding_dim: 3,
      p_chunk_target_words: 220,
      p_chunk_overlap_words: 40,
      p_include_portal_wide: true,
    });
  });

  it("reuses a supplied query embedding instead of regenerating it", async () => {
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: [], error: null }),
    );

    const { searchAcceleratorDocumentContextChunks } = await import("@/lib/accelerator/document-context");
    await searchAcceleratorDocumentContextChunks({
      db: db as never,
      includePortalWide: true,
      portalId: "portal-1",
      query: "What did the latest traction report say?",
      queryEmbedding: [0.9, 0.1, 0.3],
      matchCount: 3,
    });

    expect(generateTextEmbeddingMock).not.toHaveBeenCalled();
    const rpcCall = findRpcCall(
      db.rpcCalls,
      "accelerator_match_document_context_chunks",
    );

    expect(rpcCall?.args).toMatchObject({
      p_portal_id: "portal-1",
      p_match_count: 3,
      p_query_embedding: "[0.9,0.1,0.3]",
      p_embedding_dim: 3,
      p_include_portal_wide: true,
    });
  });

  it("does not search indexed chunks without member, object, or explicit portal-wide scope", async () => {
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: [], error: null }),
    );

    const { searchAcceleratorDocumentContextChunks } = await import("@/lib/accelerator/document-context");
    const matches = await searchAcceleratorDocumentContextChunks({
      db: db as never,
      portalId: "portal-1",
      query: "What did the latest traction report say?",
    });

    expect(matches).toEqual([]);
    expect(generateTextEmbeddingMock).not.toHaveBeenCalled();
    expect(db.rpcCalls).toHaveLength(0);
  });

  it("fails closed to member and managed-object scope when searching chunks", async () => {
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: [], error: null }),
    );

    const { searchAcceleratorDocumentContextChunks } = await import("@/lib/accelerator/document-context");
    await searchAcceleratorDocumentContextChunks({
      db: db as never,
      includeMatterWide: true,
      managedObjectId: "managed-object-1",
      memberId: "member-1",
      portalId: "portal-1",
      query: "What documents belong to this member?",
      queryEmbedding: [0.1, 0.2],
    });

    const rpcCall = findRpcCall(
      db.rpcCalls,
      "accelerator_match_document_context_chunks",
    );

    expect(rpcCall?.args).toMatchObject({
      p_managed_object_id: "managed-object-1",
      p_member_id: "member-1",
      p_include_matter_wide: false,
      p_include_portal_wide: false,
    });
  });

  it("keeps SQL retrieval strict when both managed object and member scope are supplied", () => {
    const migration = readFileSync(
      "supabase/migrations/215_accelerator_document_context_member_scope.sql",
      "utf8",
    );

    expect(migration).toContain(`p_managed_object_id IS NOT NULL
            AND p_member_id IS NOT NULL
            AND contexts.managed_object_id = p_managed_object_id
            AND contexts.member_id = p_member_id`);
    expect(migration).not.toContain(`(p_managed_object_id IS NOT NULL AND contexts.managed_object_id = p_managed_object_id)
          OR (p_member_id IS NOT NULL AND contexts.member_id = p_member_id)`);
  });
});
