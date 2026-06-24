import type { SupabaseClient } from "@supabase/supabase-js";
import { instantiateTenantPortalAppForLocalHarnessOnly } from "@/lib/accelerator/app-runtime";
import { createProductionSupabasePrimitiveRunStore, type AcceleratorPrimitiveRunStore } from "@/lib/accelerator/primitives";
import { createSupabaseAcceleratorStateEngineStore, type AcceleratorConnectorBindingInput, type AcceleratorStateEngineContext, type AcceleratorStateEngineStore, type PortalInstanceAccessPolicy } from "@/lib/accelerator/state-engine";
import { buildInstantiatedDraft, persistPublishedDraft } from "./publisher-finalize";
import { bindAndValidatePublishDraft } from "./publisher-preflight";
import type { ClientPortalSolutionDraft, PublishClientPortalSolutionDraftResult } from "./types";

export async function publishClientPortalSolutionDraftForLocalHarnessOnly(args: {
  db?: SupabaseClient | null;
  draft: ClientPortalSolutionDraft;
  portalId: string;
  context: AcceleratorStateEngineContext;
  store?: AcceleratorStateEngineStore | null;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  accessPolicy?: PortalInstanceAccessPolicy | null;
  actorUserId?: string | null;
  publishedAt?: string | null;
}): Promise<PublishClientPortalSolutionDraftResult> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Local harness-only client portal publish is disabled in production. Use signed Temporal provisioning.");
  }
  const db = args.db ?? null;
  const publishedAt = args.publishedAt ?? new Date().toISOString();
  const { boundDraft, sourceIntakePlan } = bindAndValidatePublishDraft({
    draft: args.draft,
    portalId: args.portalId,
    connectorBindings: args.connectorBindings ?? null,
    publishedAt,
  });

  const store = args.store ?? (db ? createSupabaseAcceleratorStateEngineStore(db) : null);
  if (!store) {
    throw new Error("Publishing a client portal solution requires a state-engine store.");
  }

  const primitiveRunStore = args.primitiveRunStore
    ?? (db ? createProductionSupabasePrimitiveRunStore(db) : null);
  const result = await instantiateTenantPortalAppForLocalHarnessOnly({
    blueprint: boundDraft.blueprint,
    sourceMappings: boundDraft.sourceMappings,
    functionBindings: boundDraft.functionBindings,
    context: {
      ...args.context,
      portalId: args.portalId,
    },
    store,
    solutionId: boundDraft.solutionId,
    solutionSlug: boundDraft.solutionSlug,
    portalId: args.portalId,
    accessPolicy: args.accessPolicy ?? null,
    connectorBindings: boundDraft.connectorBindings,
    sourceIntakePlan,
    primitiveRunStore,
    publishedAt,
  });
  const finalDraft = buildInstantiatedDraft({
    actorUserId: args.actorUserId,
    boundDraft,
    portalInstance: result.instantiated.portalInstance,
    published: result.published,
    publishedAt,
    releaseGraph: result.instantiated.releaseGraph,
  });
  await persistPublishedDraft({
    actorUserId: args.actorUserId,
    db,
    draft: finalDraft,
    expectedUpdatedAt: boundDraft.updatedAt ?? null,
    published: result.published,
    publishedAt,
  });

  return {
    draft: finalDraft,
    published: result.published,
    portalApp: result.instantiated.portalApp,
    portalInstance: result.instantiated.portalInstance,
    releaseGraph: result.instantiated.releaseGraph,
    primitiveRunId: result.instantiated.primitiveRunId,
    validation: finalDraft.validation,
  };
}
