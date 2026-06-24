import {
  readPortalDocumentContextEmbeddingConfig,
  type PortalDocumentContextChunkVersionRow,
} from "@/lib/portal-ai/core/document-context";
import type { AcceleratorRuntimeFamily } from "./runtime-family";

export const ACCELERATOR_VECTOR_GOVERNANCE_SCHEMA = "accelerator.vector_governance";
export const ACCELERATOR_VECTOR_GOVERNANCE_VERSION = 1;
export const ACCELERATOR_VECTOR_SCHEMA_VERSION = "accelerator.document_context_chunks@2026-05-16.1";
export const ACCELERATOR_VECTOR_PARSER_VERSION = "accelerator.document_parser@2026-05-16.1";

export type AcceleratorVectorMigrationMode =
  | "reuse_current_rows"
  | "mark_stale_then_reembed"
  | "dual_write_then_cutover";

export type AcceleratorVectorRelease = {
  schema: typeof ACCELERATOR_VECTOR_GOVERNANCE_SCHEMA;
  version: typeof ACCELERATOR_VECTOR_GOVERNANCE_VERSION;
  releaseId: string;
  runtimeFamily: AcceleratorRuntimeFamily;
  vectorSchemaVersion: string;
  embeddingModel: string;
  embeddingDimension: number | null;
  chunkTargetWords: number;
  chunkOverlapWords: number;
  parserVersion: string;
  migrationMode: AcceleratorVectorMigrationMode;
  evalFixtureIds: readonly string[];
};

export type AcceleratorVectorRowVersion = PortalDocumentContextChunkVersionRow & {
  runtime_family?: string | null;
  vector_schema_version?: string | null;
  parser_version?: string | null;
  processing_status?: string | null;
  last_error?: string | null;
};

export type AcceleratorVectorStaleReason =
  | "runtime_family_mismatch"
  | "schema_version_mismatch"
  | "embedding_model_mismatch"
  | "embedding_dimension_mismatch"
  | "chunking_mismatch"
  | "parser_version_mismatch"
  | "processing_failed";

export function buildAcceleratorVectorRelease(args: {
  releaseId?: string | null;
  runtimeFamily?: AcceleratorRuntimeFamily;
  embeddingModel?: string | null;
  parserVersion?: string | null;
  vectorSchemaVersion?: string | null;
  migrationMode?: AcceleratorVectorMigrationMode;
  evalFixtureIds?: readonly string[];
} = {}): AcceleratorVectorRelease {
  const embedding = readPortalDocumentContextEmbeddingConfig(args.embeddingModel);
  return {
    schema: ACCELERATOR_VECTOR_GOVERNANCE_SCHEMA,
    version: ACCELERATOR_VECTOR_GOVERNANCE_VERSION,
    releaseId: args.releaseId ?? `${args.runtimeFamily ?? "accelerator"}-vector:${ACCELERATOR_VECTOR_SCHEMA_VERSION}`,
    runtimeFamily: args.runtimeFamily ?? "accelerator",
    vectorSchemaVersion: args.vectorSchemaVersion ?? ACCELERATOR_VECTOR_SCHEMA_VERSION,
    embeddingModel: embedding.model,
    embeddingDimension: embedding.dimension,
    chunkTargetWords: embedding.chunking.targetWords,
    chunkOverlapWords: embedding.chunking.overlapWords,
    parserVersion: args.parserVersion ?? ACCELERATOR_VECTOR_PARSER_VERSION,
    migrationMode: args.migrationMode ?? "mark_stale_then_reembed",
    evalFixtureIds: args.evalFixtureIds ?? [
      "accelerator.vector.fixture.document-grounded-answer@2026-05-16",
      "accelerator.vector.fixture.block-pocket-context@2026-05-16",
    ],
  };
}

export function evaluateAcceleratorVectorRowFreshness(args: {
  row: AcceleratorVectorRowVersion;
  release: AcceleratorVectorRelease;
}) {
  const reasons: AcceleratorVectorStaleReason[] = [];
  const rowRuntimeFamily = args.row.runtime_family ?? args.release.runtimeFamily;
  const rowVectorSchema = args.row.vector_schema_version ?? args.release.vectorSchemaVersion;
  const rowParserVersion = args.row.parser_version ?? args.release.parserVersion;

  if (rowRuntimeFamily !== args.release.runtimeFamily) reasons.push("runtime_family_mismatch");
  if (rowVectorSchema !== args.release.vectorSchemaVersion) reasons.push("schema_version_mismatch");
  if (args.row.embedding_model !== args.release.embeddingModel) reasons.push("embedding_model_mismatch");
  if (args.release.embeddingDimension != null && args.row.embedding_dim !== args.release.embeddingDimension) {
    reasons.push("embedding_dimension_mismatch");
  }
  if (
    args.row.chunk_target_words !== args.release.chunkTargetWords
    || args.row.chunk_overlap_words !== args.release.chunkOverlapWords
  ) {
    reasons.push("chunking_mismatch");
  }
  if (rowParserVersion !== args.release.parserVersion) reasons.push("parser_version_mismatch");
  if (args.row.processing_status === "failed" || args.row.last_error) reasons.push("processing_failed");

  return {
    stale: reasons.length > 0,
    reasons,
    action: reasons.includes("runtime_family_mismatch") || reasons.includes("processing_failed")
      ? "quarantine"
      : reasons.length > 0
        ? "reembed"
        : "reuse",
  } as const;
}

export function buildAcceleratorVectorMigrationPlan(args: {
  current: AcceleratorVectorRelease;
  target: AcceleratorVectorRelease;
}) {
  const dimensionChanged = args.current.embeddingDimension !== args.target.embeddingDimension;
  const modelChanged = args.current.embeddingModel !== args.target.embeddingModel;
  const chunkingChanged = args.current.chunkTargetWords !== args.target.chunkTargetWords
    || args.current.chunkOverlapWords !== args.target.chunkOverlapWords;
  const parserChanged = args.current.parserVersion !== args.target.parserVersion;

  return {
    schema: "accelerator.vector_migration_plan",
    version: 1,
    fromReleaseId: args.current.releaseId,
    toReleaseId: args.target.releaseId,
    requiresFullReembed: dimensionChanged || modelChanged || chunkingChanged || parserChanged,
    requiresParallelIndex: dimensionChanged,
    staleReasons: [
      modelChanged ? "embedding_model_mismatch" : null,
      dimensionChanged ? "embedding_dimension_mismatch" : null,
      chunkingChanged ? "chunking_mismatch" : null,
      parserChanged ? "parser_version_mismatch" : null,
    ].filter((reason): reason is AcceleratorVectorStaleReason => Boolean(reason)),
    steps: [
      "record_target_vector_release",
      dimensionChanged ? "create_parallel_ivfflat_index" : null,
      "mark_nonmatching_rows_stale",
      "enqueue_reembed_jobs",
      "run_vector_recall_eval_fixtures",
      dimensionChanged ? "switch_search_rpc_dimension_filter" : null,
    ].filter((step): step is string => Boolean(step)),
  };
}

export function buildAcceleratorVectorRecallEvalFixture(args: {
  fixtureId: string;
  release: AcceleratorVectorRelease;
  query: string;
  expectedContextIds: readonly string[];
  minRecallAtK?: number;
  k?: number;
}) {
  return {
    schema: "accelerator.vector_recall_eval_fixture",
    version: 1,
    fixtureId: args.fixtureId,
    releaseId: args.release.releaseId,
    runtimeFamily: args.release.runtimeFamily,
    vectorSchemaVersion: args.release.vectorSchemaVersion,
    embeddingModel: args.release.embeddingModel,
    embeddingDimension: args.release.embeddingDimension,
    query: args.query,
    expectedContextIds: args.expectedContextIds,
    k: args.k ?? 5,
    minRecallAtK: args.minRecallAtK ?? 0.8,
  };
}
