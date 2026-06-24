import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildAcceleratorProjectionStatusSet,
  markAcceleratorProjectionFailed,
} from "./projection-status";
import type { AcceleratorPrimitiveRunRecord } from "./runtime";

export type AcceleratorPrimitiveRecordingMode = "best_effort" | "required";

export type AcceleratorPrimitiveRunStore = {
  rememberIdempotency: (key: string, inputHash: string, runId: string) => Promise<void> | void;
  readIdempotentRun?: (key: string) => Promise<{ inputHash: string; runId: string } | null> | { inputHash: string; runId: string } | null;
  recordRun: (record: AcceleratorPrimitiveRunRecord) => Promise<void> | void;
};

export function resolveDefaultAcceleratorPrimitiveRecordingMode(): AcceleratorPrimitiveRecordingMode {
  return process.env.NODE_ENV === "production" ? "required" : "best_effort";
}

export function resolveProductionAcceleratorPrimitiveRecordingMode(): AcceleratorPrimitiveRecordingMode {
  return process.env.NODE_ENV === "test" ? "best_effort" : "required";
}

export function assertAcceleratorPrimitiveRunStore(args: {
  primitiveId: string;
  store: AcceleratorPrimitiveRunStore | null;
  recordingMode: AcceleratorPrimitiveRecordingMode;
}) {
  if (args.recordingMode === "required" && !args.store) {
    throw new Error(`Primitive ${args.primitiveId} requires a durable run store.`);
  }
}

export function createSupabasePrimitiveRunStore(db: SupabaseClient): AcceleratorPrimitiveRunStore {
  return {
    readIdempotentRun: async (key) => {
      const { data, error } = await db
        .from("accelerator_primitive_runs")
        .select("id,input_hash")
        .eq("idempotency_key", key)
        .maybeSingle();

      if (error) {
        throw new Error(`Failed to read primitive idempotency record: ${readSupabaseErrorMessage(error)}`);
      }

      const row = data as { id?: unknown; input_hash?: unknown } | null;
      if (!row || typeof row.id !== "string" || typeof row.input_hash !== "string") {
        return null;
      }

      return {
        runId: row.id,
        inputHash: row.input_hash,
      };
    },
    rememberIdempotency: () => undefined,
    recordRun: async (record) => {
      const { error } = await db.from("accelerator_primitive_runs").upsert({
        id: record.runId,
        primitive_id: record.primitiveId,
        tenant_id: record.tenantId,
        portal_id: record.portalId,
        data_plane_id: record.dataPlaneId ?? null,
        runtime_scope_id: record.runtimeScopeId ?? null,
        projection_target_id: record.projectionTargetId ?? null,
        projection_target_kind: record.projectionTargetKind ?? null,
        actor_id: record.actorId,
        actor_class: record.actorClass,
        requested_surface: record.requestedSurface,
        release_id: record.releaseId,
        input_hash: record.inputHash,
        output_hash: record.outputHash,
        response_summary: record.responseSummary,
        idempotency_key: record.idempotencyKey,
        status: record.status,
        started_at: record.startedAt,
        completed_at: record.completedAt,
        error_class: record.errorClass,
        error_message: record.errorMessage,
        cache_tags: record.cacheTags,
        resource_handles: record.resourceHandles,
        policy_decision: record.policyDecision,
        observability_context: record.observability,
        metadata: record.metadata,
      });

      if (error) {
        throw new Error(`Failed to record primitive run ${record.runId}: ${readSupabaseErrorMessage(error)}`);
      }

      await recordDerivedProjectionFailures(db, record);
    },
  };
}

export function createBestEffortSupabasePrimitiveRunStore(db: SupabaseClient): AcceleratorPrimitiveRunStore {
  const strictStore = createSupabasePrimitiveRunStore(db);

  return {
    readIdempotentRun: async (key) => {
      try {
        return await strictStore.readIdempotentRun?.(key) ?? null;
      } catch {
        // Transitional tests and partially migrated environments keep running; production paths use the strict store.
        return null;
      }
    },
    rememberIdempotency: () => undefined,
    recordRun: async (record) => {
      try {
        await strictStore.recordRun(record);
      } catch {
        // Transitional tests and partially migrated environments keep running; production paths use the strict store.
      }
    },
  };
}

export function createProductionSupabasePrimitiveRunStore(db: SupabaseClient): AcceleratorPrimitiveRunStore {
  return process.env.NODE_ENV === "test"
    ? createBestEffortSupabasePrimitiveRunStore(db)
    : createSupabasePrimitiveRunStore(db);
}

function readSupabaseErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }

  return "unknown Supabase error";
}

async function recordDerivedProjectionFailures(db: SupabaseClient, record: AcceleratorPrimitiveRunRecord) {
  if (record.status !== "failed") {
    return;
  }

  const projections = buildAcceleratorProjectionStatusSet({
    tenantId: record.tenantId,
    portalId: record.portalId,
    sourcePrimitiveRunId: record.runId,
    sourceWorkflowRunId: record.observability.workflowRunId,
    sourceEventId: null,
    releaseId: record.releaseId,
    inputHash: record.inputHash,
    occurredAt: record.startedAt,
    acceptedAt: record.completedAt,
  }).map((projection) => markAcceleratorProjectionFailed(projection, {
    reason: record.errorMessage ?? "Primitive run failed before derived projection completed.",
    failedAt: record.completedAt,
    errorClass: record.errorClass,
    errorMessage: record.errorMessage,
  }));

  for (const projection of projections) {
    const row = {
      tenant_id: projection.tenantId,
      portal_id: projection.portalId,
      source_primitive_run_id: projection.sourcePrimitiveRunId,
      source_workflow_run_id: projection.sourceWorkflowRunId,
      source_event_id: projection.sourceEventId,
      release_id: projection.releaseId,
      projection_kind: projection.projectionKind,
      projection_key: projection.projectionId,
      resource_id: projection.resourceId,
      input_hash: projection.inputHash,
      output_hash: projection.outputHash,
      error_class: projection.errorClass,
      occurred_at: projection.occurredAt,
      accepted_at: projection.acceptedAt,
      status: projection.status,
      indexed_at: projection.indexedAt,
      stale_reason: projection.staleReason,
      last_error: projection.errorMessage,
      metadata: {
        schema: projection.schema,
        version: projection.version,
      },
    };

    const existing = await findProjectionStatusRow(db, {
      portalId: projection.portalId,
      projectionKey: projection.projectionId,
      projectionKind: projection.projectionKind,
      tenantId: projection.tenantId,
    });
    const { error } = existing
      ? await db.from("accelerator_projection_statuses").update(row).eq("id", existing.id)
      : await db.from("accelerator_projection_statuses").insert(row);
    if (error) {
      throw new Error(`Failed to record projection status ${projection.projectionId}: ${readSupabaseErrorMessage(error)}`);
    }
  }
}

async function findProjectionStatusRow(
  db: SupabaseClient,
  scope: {
    portalId: string | null;
    projectionKey: string;
    projectionKind: string;
    tenantId: string;
  },
) {
  let query = db
    .from("accelerator_projection_statuses")
    .select("id")
    .eq("tenant_id", scope.tenantId)
    .eq("projection_kind", scope.projectionKind)
    .eq("projection_key", scope.projectionKey)
    .limit(1);
  query = scope.portalId ? query.eq("portal_id", scope.portalId) : query.is("portal_id", null);
  const { data, error } = await query.maybeSingle();

  if (error) {
    throw new Error(`Failed to read projection status ${scope.projectionKey}: ${readSupabaseErrorMessage(error)}`);
  }

  const row = data as { id?: unknown } | null;
  return typeof row?.id === "string" ? { id: row.id } : null;
}
