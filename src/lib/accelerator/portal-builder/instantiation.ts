import { instantiatePortalSolution } from "@/lib/accelerator/state-engine/portal-instantiation";
import type { AcceleratorPrimitiveRunStore } from "@/lib/accelerator/primitives";
import {
  startAcceleratorPortalAppProvisioningTemporalWorkflow,
  type AcceleratorTemporalClientLike,
} from "@/lib/accelerator/orchestration/temporal/client";
import type {
  AcceleratorConnectorBindingInput,
  AcceleratorStateEngineContext,
  PortalInstanceAccessPolicy,
} from "@/lib/accelerator/state-engine/contracts";
import type { AcceleratorStateEngineStore } from "@/lib/accelerator/state-engine/store";
import { buildTenantPortalReleaseIdentityHashes } from "@/lib/accelerator/app-runtime/publish-identity";
import type { PortalBlueprint } from "./blueprints";
import type { PortalFunctionBinding } from "./function-bindings";
import type { PortalSourceMapping } from "./source-mappings";
import { publishPortalBlueprint } from "./runtime";

export type PublishPortalRuntimeBaseArgs = {
  blueprint: PortalBlueprint;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  context: AcceleratorStateEngineContext;
  solutionId: string;
  solutionSlug: string;
  portalId: string;
  accessPolicy?: PortalInstanceAccessPolicy | null;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[];
  publishedAt?: string | null;
};

export async function publishAndInstantiatePortalRuntimeForLocalHarnessOnly(args: PublishPortalRuntimeBaseArgs & {
  store: AcceleratorStateEngineStore;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
}) {
  const published = publishPortalBlueprint({
    blueprint: args.blueprint,
    sourceMappings: args.sourceMappings,
    functionBindings: args.functionBindings,
    ...buildTenantPortalReleaseIdentityHashes({
      accessPolicy: args.accessPolicy ?? null,
      connectorBindings: args.connectorBindings ?? [],
    }),
    publishedAt: args.publishedAt ?? null,
  });
  const instantiated = await instantiatePortalSolution({
    context: { ...args.context, releaseId: published.release.releaseId },
    input: {
      solutionId: args.solutionId,
      solutionSlug: args.solutionSlug,
      portalId: args.portalId ?? null,
      blueprint: published.blueprint,
      blueprintRelease: published.release,
      sourceMappings: args.sourceMappings,
      functionBindings: args.functionBindings,
      connectorBindings: args.connectorBindings,
      accessPolicy: args.accessPolicy ?? null,
      instantiatedAt: args.publishedAt ?? null,
    },
    store: args.store,
    primitiveRunStore: args.primitiveRunStore ?? null,
  });

  return {
    published,
    instantiated,
  };
}

/**
 * @deprecated Use `createTenantPortalApp` for production orchestration or
 * `instantiateTenantPortalAppForLocalHarnessOnly` when a unit/local harness
 * explicitly needs the direct state-engine path.
 */
export async function publishAndInstantiatePortalRuntime(args: PublishPortalRuntimeBaseArgs & {
  store: AcceleratorStateEngineStore;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
}) {
  return publishAndInstantiatePortalRuntimeForLocalHarnessOnly(args);
}

export async function publishAndStartPortalRuntimeProvisioningWorkflow(args: PublishPortalRuntimeBaseArgs & {
  temporalClient: AcceleratorTemporalClientLike;
}) {
  const published = publishPortalBlueprint({
    blueprint: args.blueprint,
    sourceMappings: args.sourceMappings,
    functionBindings: args.functionBindings,
    ...buildTenantPortalReleaseIdentityHashes({
      accessPolicy: args.accessPolicy ?? null,
      connectorBindings: args.connectorBindings ?? [],
    }),
    publishedAt: args.publishedAt ?? null,
  });
  const temporal = await startAcceleratorPortalAppProvisioningTemporalWorkflow({
    client: args.temporalClient,
    input: {
      tenantId: args.context.tenantId,
      tenantSlug: args.context.tenantContext.tenantSlug,
      portalId: args.portalId,
      solutionId: args.solutionId,
      solutionSlug: args.solutionSlug,
      blueprint: published.blueprint,
      blueprintRelease: published.release,
      sourceMappings: args.sourceMappings,
      functionBindings: args.functionBindings,
      connectorBindings: args.connectorBindings ?? [],
      accessPolicy: args.accessPolicy ?? null,
      instantiatedAt: args.publishedAt ?? null,
      actorId: args.context.tenantContext.userId,
      inputHash: published.release.releaseInputHash,
    },
  });

  return {
    published,
    temporal,
  };
}
