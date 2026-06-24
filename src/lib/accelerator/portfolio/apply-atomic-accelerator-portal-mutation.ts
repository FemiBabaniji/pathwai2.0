import type { SupabaseClient } from "@supabase/supabase-js";
import type { KnownQueueJobName, QueueJobPayload } from "@/lib/queue/types";
import {
  createProductionSupabasePrimitiveRunStore,
  resolveProductionAcceleratorPrimitiveRecordingMode,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveActorClass,
} from "@/lib/accelerator/primitives";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  buildAcceleratorPrimitiveQueueMetadata,
  type AcceleratorPrimitiveQueueContext,
  wrapPrimitiveQueuePayload,
} from "@/lib/accelerator/primitives/queue";
import { revalidateAcceleratorPrimitiveCacheTags } from "@/lib/server/next-data-cache";

export type AcceleratorAtomicMutationEvent = {
  eventType: string;
  payload: Record<string, unknown>;
  actorId?: string | null;
  actorType?: string | null;
  automationAccountId?: string | null;
};

export type AcceleratorAtomicMutationBackgroundJob<Name extends KnownQueueJobName = KnownQueueJobName> = {
  jobType: Name;
  payload: QueueJobPayload<Name>;
  tenantId?: string | null;
  idempotencyKey?: string | null;
  queueName?: string | null;
  scheduledFor?: string | null;
  maxAttempts?: number | null;
};

type AtomicMutationRpcResponse = {
  eventIds?: unknown;
  jobs?: unknown;
} | null;

export type ApplyAtomicAcceleratorPortalMutationResult = {
  eventIds: readonly string[];
  jobs: readonly {
    jobType: string;
    jobId: string | null;
    duplicate: boolean;
    idempotencyKey: string | null;
  }[];
};

export type AcceleratorAtomicMutationMergeSemantics = "reject_stale" | "allow_declared_merge";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeEventIds(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function normalizeJobs(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        return null;
      }

      const record = entry as Record<string, unknown>;
      const jobType = readString(record.jobType);
      if (!jobType) return null;

      return {
        jobType,
        jobId: readString(record.jobId),
        duplicate: record.duplicate === true,
        idempotencyKey: readString(record.idempotencyKey),
      };
    })
    .filter((entry): entry is {
      jobType: string;
      jobId: string | null;
      duplicate: boolean;
      idempotencyKey: string | null;
    } => Boolean(entry));
}

export async function applyAtomicAcceleratorPortalMutation(args: {
  db: SupabaseClient;
  engagementId: string;
  tenantId: string;
  portalState: unknown;
  portalStateGated?: unknown;
  portalName?: string | null;
  expectedRevision?: string | null;
  expectedHeadHash?: string | null;
  mergeSemantics?: AcceleratorAtomicMutationMergeSemantics | null;
  events: readonly AcceleratorAtomicMutationEvent[];
  backgroundJobs?: readonly AcceleratorAtomicMutationBackgroundJob[];
}) : Promise<ApplyAtomicAcceleratorPortalMutationResult> {
  const primaryEvent = args.events[0] ?? null;
  const actorClass = resolveAtomicMutationActorClass(primaryEvent);
  const nextRevision = buildAcceleratorPortalStateRevision(args.portalState);

  return runAcceleratorPrimitive<unknown, ApplyAtomicAcceleratorPortalMutationResult>({
    primitiveId: "accelerator.mutate.portal_state",
    actor: {
      actorId: primaryEvent?.actorId ?? null,
      actorClass,
      tenantId: args.tenantId,
      portalId: args.engagementId,
    },
    scope: {
      tenantId: args.tenantId,
      portalId: args.engagementId,
      requestedSurface: resolveAtomicMutationSurface(actorClass),
    },
    input: {
      engagementId: args.engagementId,
      portalName: readString(args.portalName),
      portalState: args.portalState,
      portalStateGated: args.portalStateGated ?? null,
      eventTypes: args.events.map((event) => event.eventType),
      backgroundJobTypes: (args.backgroundJobs ?? []).map((job) => job.jobType),
      replacesGatedState: typeof args.portalStateGated !== "undefined",
      expectedRevision: readString(args.expectedRevision),
      expectedHeadHash: readString(args.expectedHeadHash),
      mergeSemantics: args.mergeSemantics ?? "reject_stale",
      nextRevision,
    },
    store: createProductionSupabasePrimitiveRunStore(args.db),
    recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
    invalidateCache: revalidateAcceleratorPrimitiveCacheTags,
    handler: (_input, context) => applyAtomicAcceleratorPortalMutationImpl(args, context, nextRevision),
  });
}

async function applyAtomicAcceleratorPortalMutationImpl(args: {
  db: SupabaseClient;
  engagementId: string;
  tenantId: string;
  portalState: unknown;
  portalStateGated?: unknown;
  portalName?: string | null;
  expectedRevision?: string | null;
  expectedHeadHash?: string | null;
  mergeSemantics?: AcceleratorAtomicMutationMergeSemantics | null;
  events: readonly AcceleratorAtomicMutationEvent[];
  backgroundJobs?: readonly AcceleratorAtomicMutationBackgroundJob[];
},
context: AcceleratorPrimitiveQueueContext,
nextRevision: string,
) : Promise<ApplyAtomicAcceleratorPortalMutationResult> {
  const previousRevision = readString(args.expectedRevision) ?? readString(args.expectedHeadHash);
  const revisionMetadata = {
    previousRevision,
    expectedRevision: readString(args.expectedRevision),
    expectedHeadHash: readString(args.expectedHeadHash),
    nextRevision,
    primitiveRunId: context.runId,
    mergeSemantics: args.mergeSemantics ?? "reject_stale",
  };
  const rpcArgs: Record<string, unknown> = {
    p_engagement_id: args.engagementId,
    p_tenant_id: args.tenantId,
    p_portal_name: readString(args.portalName),
    p_portal_state: args.portalState,
    p_events: args.events.map((event) => ({
      eventType: event.eventType,
      payload: {
        ...event.payload,
        primitiveRevision: revisionMetadata,
      },
      actorId: readString(event.actorId),
      actorType: readString(event.actorType) ?? "user",
      automationAccountId: readString(event.automationAccountId),
    })),
    p_background_jobs: (args.backgroundJobs ?? []).map((job) => {
      const primitiveQueue = buildAcceleratorPrimitiveQueueMetadata({ context });
      return {
      jobType: job.jobType,
      payload: wrapPrimitiveQueuePayload(job.payload, primitiveQueue),
      tenantId: readString(job.tenantId) ?? args.tenantId,
      idempotencyKey: readString(job.idempotencyKey),
      queueName: readString(job.queueName) ?? "default",
      scheduledFor: readString(job.scheduledFor),
      maxAttempts: typeof job.maxAttempts === "number" && Number.isFinite(job.maxAttempts)
        ? job.maxAttempts
        : null,
      primitiveRunId: primitiveQueue.primitiveRunId,
      workflowRunId: primitiveQueue.workflowRunId,
      releaseId: primitiveQueue.releaseId,
      inputHash: primitiveQueue.inputHash,
      payloadVersion: primitiveQueue.version,
    };
    }),
    p_expected_revision: readString(args.expectedRevision),
    p_expected_head_hash: readString(args.expectedHeadHash),
    p_next_revision: nextRevision,
    p_primitive_run_id: context.runId,
    p_merge_semantics: args.mergeSemantics ?? "reject_stale",
  };

  if (typeof args.portalStateGated !== "undefined") {
    rpcArgs.p_portal_state_gated = args.portalStateGated;
    rpcArgs.p_replace_portal_state_gated = true;
  }

  const { data, error } = await args.db.rpc("accelerator_apply_portal_mutation", rpcArgs);

  if (error) {
    throw new Error(error.message || "Failed to apply accelerator portal mutation");
  }

  const result = (data ?? null) as AtomicMutationRpcResponse;
  return {
    eventIds: normalizeEventIds(result?.eventIds),
    jobs: normalizeJobs(result?.jobs),
  };
}

export function buildAcceleratorPortalStateRevision(portalState: unknown) {
  return `portal-state:${hashAcceleratorPrimitiveValue(portalState).slice(0, 16)}`;
}

function resolveAtomicMutationActorClass(event: AcceleratorAtomicMutationEvent | null): AcceleratorPrimitiveActorClass {
  if (event?.actorType === "system" || event?.automationAccountId) return "system";
  if (event?.actorType === "operator") return "operator";
  if (event?.actorType === "ai") return "ai";
  return "founder";
}

function resolveAtomicMutationSurface(actorClass: AcceleratorPrimitiveActorClass) {
  if (actorClass === "operator" || actorClass === "admin") return "operator" as const;
  if (actorClass === "system" || actorClass === "worker") return "worker" as const;
  if (actorClass === "ai") return "ai" as const;
  if (actorClass === "mcp") return "mcp" as const;
  return "portal" as const;
}
