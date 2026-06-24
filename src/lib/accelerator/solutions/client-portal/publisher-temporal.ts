import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildTenantPortalAppEntrypoint,
  buildTenantPortalReleaseIdentityHashes,
} from "@/lib/accelerator/app-runtime";
import { startAndAwaitAcceleratorPortalAppProvisioningTemporalWorkflow, type AcceleratorTemporalClientLike } from "@/lib/accelerator/orchestration/temporal/client";
import { publishPortalBlueprint } from "@/lib/accelerator/portal-builder";
import {
  createSupabaseAcceleratorStateEngineStore,
  type AcceleratorConnectorBindingInput,
  type AcceleratorPortalInstance,
  type AcceleratorStateEngineContext,
  type PortalInstanceAccessPolicy,
} from "@/lib/accelerator/state-engine";
import { toPortalInstance } from "@/lib/accelerator/state-engine/supabase-store-mappers";
import { buildInstantiatedDraft, persistPublishedDraft } from "./publisher-finalize";
import { bindAndValidatePublishDraft } from "./publisher-preflight";
import { assertProvisioningResultReadyForPublish } from "./publisher-provisioning-gate";
import type { ClientPortalSolutionDraft, PublishClientPortalSolutionDraftWithTemporalResult } from "./types";

export async function publishClientPortalSolutionDraftWithTemporalProvisioning(args: {
  db?: SupabaseClient | null;
  draft: ClientPortalSolutionDraft;
  portalId: string;
  context: AcceleratorStateEngineContext;
  temporalClient: AcceleratorTemporalClientLike;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  accessPolicy?: PortalInstanceAccessPolicy | null;
  actorUserId?: string | null;
  expectedDraftUpdatedAt?: string | null;
  onTemporalProvisioningAttempted?: (() => void) | null;
  publishedAt?: string | null;
  publishIntentEvidenceHash?: string | null;
  publishIntentId?: string | null;
  releaseProvenanceHash?: string | null;
}): Promise<PublishClientPortalSolutionDraftWithTemporalResult> {
  const db = args.db ?? null;
  const publishedAt = args.publishedAt ?? new Date().toISOString();
  const { boundDraft, sourceIntakePlan } = bindAndValidatePublishDraft({
    draft: args.draft,
    portalId: args.portalId,
    connectorBindings: args.connectorBindings ?? null,
    publishedAt,
  });
  const releaseIdentity = buildTenantPortalReleaseIdentityHashes({
    accessPolicy: args.accessPolicy ?? null,
    connectorBindings: boundDraft.connectorBindings,
    sourceIntakePlan,
  });

  const published = publishPortalBlueprint({
    blueprint: boundDraft.blueprint,
    sourceMappings: boundDraft.sourceMappings,
    functionBindings: boundDraft.functionBindings,
    ...releaseIdentity,
    publishedAt,
    releaseProvenanceHash: args.releaseProvenanceHash ?? null,
  });
  args.onTemporalProvisioningAttempted?.();
  const temporal = await startAndAwaitAcceleratorPortalAppProvisioningTemporalWorkflow({
    client: args.temporalClient,
    input: buildTemporalProvisioningInput({
      accessPolicy: args.accessPolicy ?? null,
      boundDraft,
      context: args.context,
      portalId: args.portalId,
      published,
      publishedAt,
      publishIntentEvidenceHash: args.publishIntentEvidenceHash ?? null,
      publishIntentId: args.publishIntentId ?? null,
      sourceIntakePlan,
    }),
  });
  const workflowResult = temporal.result;
  assertProvisioningResultReadyForPublish({
    result: workflowResult,
    runId: temporal.runId,
  });
  if (!db) throw new Error("DB-backed publish is required to load the generated portal runtime.");
  const runtimeStore = createSupabaseAcceleratorStateEngineStore(db);
  const portalInstance = await readPortalInstanceForWorkflowResult({
    db,
    portalId: args.portalId,
    portalInstanceId: workflowResult.portalInstanceId,
    releaseId: workflowResult.releaseId,
    tenantId: args.context.tenantId,
  });
  if (!portalInstance || portalInstance.runtimeState !== "published" || !portalInstance.appRuntime) {
    throw new Error("Temporal publish completed without a published portal runtime row.");
  }
  const releaseGraph = await runtimeStore.readReleaseGraph(workflowResult.releaseId, {
    tenantId: args.context.tenantId,
    portalId: args.portalId,
    releaseId: workflowResult.releaseId,
  });
  if (!releaseGraph) {
    throw new Error("Temporal publish completed without a durable release graph row.");
  }
  const portalApp = portalInstance.appRuntime;
  const finalDraft = buildInstantiatedDraft({
    actorUserId: args.actorUserId,
    boundDraft,
    portalInstance,
    published,
    publishedAt,
    releaseGraph,
  });
  await persistPublishedDraft({
    actorUserId: args.actorUserId,
    db,
    draft: finalDraft,
    expectedUpdatedAt: args.expectedDraftUpdatedAt ?? boundDraft.updatedAt ?? null,
    published,
    publishedAt,
  });

  return {
    draft: finalDraft,
    published,
    portalApp,
    portalInstance,
    releaseGraph,
    primitiveRunId: workflowResult.primitiveRunId,
    validation: finalDraft.validation,
    temporal: {
      workflowId: temporal.workflowId,
      runId: temporal.runId,
      workflowType: temporal.plan.workflowType,
      taskQueue: temporal.plan.taskQueue,
      started: temporal.started,
      attached: temporal.attached,
      attachedExecution: temporal.attachedExecution,
    },
    provisioning: {
      generatedAppHref: buildTenantPortalAppEntrypoint({
        portalId: portalInstance.portalId,
        releaseId: portalApp.blueprintReleaseId,
      }),
      workflowResult,
    },
  };
}

async function readPortalInstanceForWorkflowResult(args: {
  db: SupabaseClient;
  portalInstanceId: string;
  portalId: string;
  releaseId: string;
  tenantId: string;
}): Promise<AcceleratorPortalInstance | null> {
  const { data, error } = await args.db
    .from("accelerator_portal_instances")
    .select("*")
    .eq("portal_instance_id", args.portalInstanceId)
    .eq("tenant_id", args.tenantId)
    .eq("portal_id", args.portalId)
    .eq("blueprint_release_id", args.releaseId)
    .maybeSingle();
  if (error) {
    throw new Error(error.message || "Failed to read workflow portal instance.");
  }
  return data && typeof data === "object" && !Array.isArray(data)
    ? toPortalInstance(data as Record<string, unknown>)
    : null;
}

function buildTemporalProvisioningInput(args: {
  accessPolicy: PortalInstanceAccessPolicy | null;
  boundDraft: ClientPortalSolutionDraft;
  context: AcceleratorStateEngineContext;
  portalId: string;
  published: PublishClientPortalSolutionDraftWithTemporalResult["published"];
  publishedAt: string;
  publishIntentEvidenceHash: string | null;
  publishIntentId: string | null;
  sourceIntakePlan: NonNullable<ReturnType<typeof bindAndValidatePublishDraft>["sourceIntakePlan"]>;
}) {
  return {
    tenantId: args.context.tenantId,
    tenantSlug: args.context.tenantContext.tenantSlug,
    portalId: args.portalId,
    solutionId: args.boundDraft.solutionId,
    solutionSlug: args.boundDraft.solutionSlug,
    blueprint: args.published.blueprint,
    blueprintRelease: args.published.release,
    sourceMappings: args.boundDraft.sourceMappings,
    functionBindings: args.boundDraft.functionBindings,
    connectorBindings: args.boundDraft.connectorBindings,
    sourceIntakePlan: args.sourceIntakePlan,
    accessPolicy: args.accessPolicy,
    instantiatedAt: args.publishedAt,
    actorId: args.context.tenantContext.userId,
    inputHash: args.published.release.releaseInputHash,
    publishIntentEvidenceHash: args.publishIntentEvidenceHash,
    publishIntentId: args.publishIntentId,
  };
}
