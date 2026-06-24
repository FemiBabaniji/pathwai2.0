import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcceleratorPrimitiveContract } from "@/lib/accelerator/packet/primitive-contracts";
import type { AcceleratorPrimitiveActor, AcceleratorPrimitiveScope } from "./policy";
import { hashAcceleratorPrimitiveValue } from "./stable-hash";

export type AcceleratorWorkflowRunStatus = "started" | "succeeded" | "failed";
export type AcceleratorWorkflowBlockRunStatus = AcceleratorWorkflowRunStatus | "skipped";

export type AcceleratorWorkflowRun = {
  workflowDefinitionId: string;
  workflowReleaseId: string;
  workflowRunId: string;
  tenantId: string;
  portalId: string | null;
  actorId: string | null;
  actorClass: string;
  sourceEventId: string | null;
  occurredAt: string;
  acceptedAt: string;
  status: AcceleratorWorkflowRunStatus;
  error: string | null;
  metadata?: Record<string, unknown> | null;
};

export type AcceleratorWorkflowBlockRun = {
  workflowRunId: string;
  blockRunId: string;
  blockType: string;
  primitiveId: string;
  inputHash: string;
  outputHash: string | null;
  startedAt: string;
  completedAt: string | null;
  occurredAt: string;
  status: AcceleratorWorkflowBlockRunStatus;
  error: string | null;
  parentBlockRunIds: readonly string[];
  parentPocketRef: string | null;
  metadata?: Record<string, unknown> | null;
};

export type AcceleratorWorkflowRunStore = {
  recordWorkflowRun: (record: AcceleratorWorkflowRun) => Promise<void> | void;
  recordBlockRun: (record: AcceleratorWorkflowBlockRun) => Promise<void> | void;
};

export function buildAcceleratorWorkflowRun(args: {
  workflowDefinitionId: string;
  workflowReleaseId: string;
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  sourceEventId?: string | null;
  occurredAt?: string | null;
  acceptedAt?: string | null;
  workflowRunId?: string | null;
  status?: AcceleratorWorkflowRunStatus;
}): AcceleratorWorkflowRun {
  const acceptedAt = args.acceptedAt ?? new Date().toISOString();
  const workflowRunId = args.workflowRunId ?? crypto.randomUUID();

  return {
    workflowDefinitionId: args.workflowDefinitionId,
    workflowReleaseId: args.workflowReleaseId,
    workflowRunId,
    tenantId: args.scope.tenantId,
    portalId: args.scope.portalId ?? null,
    actorId: args.actor.actorId,
    actorClass: args.actor.actorClass,
    sourceEventId: args.sourceEventId ?? args.scope.sourceEventId ?? null,
    occurredAt: args.occurredAt ?? acceptedAt,
    acceptedAt,
    status: args.status ?? "started",
    error: null,
  };
}

export function buildAcceleratorWorkflowBlockRun(args: {
  workflowRun: AcceleratorWorkflowRun;
  contract: AcceleratorPrimitiveContract;
  blockType?: string | null;
  input: unknown;
  output?: unknown;
  error?: unknown;
  parentBlockRunIds?: readonly string[];
  parentPocketRef?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  occurredAt?: string | null;
}): AcceleratorWorkflowBlockRun {
  const completedAt = args.completedAt ?? (args.error ? null : new Date().toISOString());
  const status: AcceleratorWorkflowBlockRunStatus = args.error ? "failed" : "succeeded";

  return {
    workflowRunId: args.workflowRun.workflowRunId,
    blockRunId: crypto.randomUUID(),
    blockType: args.blockType ?? args.contract.kind,
    primitiveId: args.contract.primitiveId,
    inputHash: hashAcceleratorPrimitiveValue(args.input),
    outputHash: typeof args.output === "undefined" ? null : hashAcceleratorPrimitiveValue(args.output),
    startedAt: args.startedAt ?? new Date().toISOString(),
    completedAt,
    occurredAt: args.occurredAt ?? args.workflowRun.occurredAt,
    status,
    error: args.error instanceof Error ? args.error.message : typeof args.error === "string" ? args.error : null,
    parentBlockRunIds: args.parentBlockRunIds ?? [],
    parentPocketRef: args.parentPocketRef ?? null,
  };
}

export function createBestEffortSupabaseWorkflowRunStore(db: SupabaseClient): AcceleratorWorkflowRunStore {
  return {
    recordWorkflowRun: async (record) => {
      try {
        await db.from("accelerator_workflow_runs").upsert({
          id: record.workflowRunId,
          workflow_definition_id: record.workflowDefinitionId,
          workflow_release_id: record.workflowReleaseId,
          tenant_id: record.tenantId,
          portal_id: record.portalId,
          actor_id: record.actorId,
          actor_class: record.actorClass,
          source_event_id: record.sourceEventId,
          occurred_at: record.occurredAt,
          accepted_at: record.acceptedAt,
          status: record.status,
          error: record.error ? { message: record.error } : null,
          metadata: record.metadata ?? {},
        });
      } catch {
        // Workflow audit writes are best-effort until every environment has the migration.
      }
    },
    recordBlockRun: async (record) => {
      try {
        await db.from("accelerator_workflow_block_runs").upsert({
          id: record.blockRunId,
          workflow_run_id: record.workflowRunId,
          primitive_id: record.primitiveId,
          block_type: record.blockType,
          input_hash: record.inputHash,
          output_hash: record.outputHash,
          started_at: record.startedAt,
          completed_at: record.completedAt,
          occurred_at: record.occurredAt,
          status: record.status,
          error: record.error ? { message: record.error } : null,
          parent_block_run_ids: record.parentBlockRunIds,
          parent_pocket_ref: record.parentPocketRef,
          metadata: record.metadata ?? {},
        });
      } catch {
        // Workflow audit writes are best-effort until every environment has the migration.
      }
    },
  };
}
