import { describe, expect, it } from "vitest";
import {
  buildAcceleratorPrimitiveRelease,
  buildAcceleratorVectorMigrationPlan,
  buildAcceleratorVectorRecallEvalFixture,
  buildAcceleratorVectorRelease,
  evaluateAcceleratorVectorRowFreshness,
} from "@/lib/accelerator/primitives";

describe("accelerator vector governance", () => {
  it("records embedding, chunking, parser, and eval metadata on primitive releases", () => {
    const release = buildAcceleratorPrimitiveRelease({
      releaseId: "accelerator-release:test",
      createdAt: "2026-05-16T00:00:00.000Z",
    });

    expect(release.vectorRelease).toMatchObject({
      schema: "accelerator.vector_governance",
      runtimeFamily: "accelerator",
      vectorSchemaVersion: release.vectorSchemaVersion,
      embeddingModel: "text-embedding-3-small",
      embeddingDimension: 1536,
      chunkTargetWords: 220,
      chunkOverlapWords: 40,
      parserVersion: "accelerator.document_parser@2026-05-16.1",
      migrationMode: "mark_stale_then_reembed",
    });
    expect(release.vectorRelease.evalFixtureIds.length).toBeGreaterThan(0);
  });

  it("marks stale or quarantined vector rows when release fields drift", () => {
    const release = buildAcceleratorVectorRelease();

    expect(evaluateAcceleratorVectorRowFreshness({
      release,
      row: {
        embedding_model: "text-embedding-3-large",
        embedding_dim: 3072,
        chunk_target_words: 220,
        chunk_overlap_words: 40,
      },
    })).toMatchObject({
      stale: true,
      action: "reembed",
      reasons: ["embedding_model_mismatch", "embedding_dimension_mismatch"],
    });

    expect(evaluateAcceleratorVectorRowFreshness({
      release,
      row: {
        runtime_family: "immigration",
        embedding_model: "text-embedding-3-small",
        embedding_dim: 1536,
        chunk_target_words: 220,
        chunk_overlap_words: 40,
      },
    })).toMatchObject({
      stale: true,
      action: "quarantine",
      reasons: ["runtime_family_mismatch"],
    });
  });

  it("builds migration plans and recall fixtures for vector release changes", () => {
    const current = buildAcceleratorVectorRelease({ releaseId: "vector:small" });
    const target = buildAcceleratorVectorRelease({
      releaseId: "vector:large",
      embeddingModel: "text-embedding-3-large",
      migrationMode: "dual_write_then_cutover",
    });
    const plan = buildAcceleratorVectorMigrationPlan({ current, target });
    const fixture = buildAcceleratorVectorRecallEvalFixture({
      fixtureId: "accelerator.vector.fixture.traction-answer",
      release: target,
      query: "Which pilot cohort reached paid conversion?",
      expectedContextIds: ["context-1"],
      k: 3,
    });

    expect(plan).toMatchObject({
      requiresFullReembed: true,
      requiresParallelIndex: true,
      staleReasons: ["embedding_model_mismatch", "embedding_dimension_mismatch"],
    });
    expect(plan.steps).toEqual(expect.arrayContaining([
      "create_parallel_ivfflat_index",
      "mark_nonmatching_rows_stale",
      "run_vector_recall_eval_fixtures",
    ]));
    expect(fixture).toMatchObject({
      schema: "accelerator.vector_recall_eval_fixture",
      releaseId: "vector:large",
      embeddingModel: "text-embedding-3-large",
      embeddingDimension: 3072,
      expectedContextIds: ["context-1"],
      k: 3,
      minRecallAtK: 0.8,
    });
  });
});
