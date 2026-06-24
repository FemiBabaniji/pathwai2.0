import {
  publishPortalBlueprint,
  type PortalBlueprint,
  type PortalFunctionBinding,
  type PortalSourceMapping,
} from "@/lib/accelerator/portal-builder";
import type { AcceleratorPrimitiveRunStore } from "@/lib/accelerator/primitives";
import {
  buildTenantPortalAppNegationAudit,
  buildTenantPortalAppPackage,
  buildTenantPortalAppProvisioningPlan,
  instantiatePortalSolution,
  type AcceleratorStateEngineStore,
  type AcceleratorConnectorBindingInput,
  type AcceleratorStateEngineContext,
  type PortalInstanceAccessPolicy,
} from "@/lib/accelerator/state-engine";
import {
  startAcceleratorPortalAppProvisioningTemporalWorkflow,
  type AcceleratorTemporalClientLike,
} from "@/lib/accelerator/orchestration/temporal/client";
import type { AcceleratorSolutionSourceIntakePlan } from "@/lib/accelerator/solutions/source-intake-contracts";
import type { TenantPortalAppDefinition } from "./definition";
import { buildTenantPortalReleaseIdentityHashes } from "./publish-identity";
export { buildTenantPortalAppArtifact } from "./package-artifact";

export type TenantPortalAppRuntimeBaseArgs = {
  blueprint: PortalBlueprint;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  context: AcceleratorStateEngineContext;
  solutionId: string;
  solutionSlug: string;
  portalId: string;
  accessPolicy?: PortalInstanceAccessPolicy | null;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[];
  sourceIntakePlan?: AcceleratorSolutionSourceIntakePlan | null;
  publishedAt?: string | null;
};

export type CreateTenantPortalAppArgs = TenantPortalAppRuntimeBaseArgs & {
  temporalClient: AcceleratorTemporalClientLike;
};

export type CreateTenantPortalAppFromDefinitionArgs = {
  definition: TenantPortalAppDefinition;
  context: TenantPortalAppRuntimeBaseArgs["context"];
  temporalClient: AcceleratorTemporalClientLike;
  accessPolicy?: TenantPortalAppRuntimeBaseArgs["accessPolicy"];
  sourceIntakePlan?: TenantPortalAppRuntimeBaseArgs["sourceIntakePlan"];
  publishedAt?: string | null;
};

export type InstantiateTenantPortalAppForLocalHarnessOnlyArgs = TenantPortalAppRuntimeBaseArgs & {
  store: AcceleratorStateEngineStore;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
};

export type InstantiateTenantPortalAppDefinitionForLocalHarnessOnlyArgs = Omit<CreateTenantPortalAppFromDefinitionArgs, "temporalClient"> & {
  store: AcceleratorStateEngineStore;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
};

export async function createTenantPortalApp(args: CreateTenantPortalAppArgs) {
  const releaseIdentity = buildTenantPortalReleaseIdentityHashes({
    accessPolicy: args.accessPolicy ?? null,
    connectorBindings: args.connectorBindings ?? [],
    sourceIntakePlan: args.sourceIntakePlan ?? null,
  });
  const published = publishPortalBlueprint({
    blueprint: args.blueprint,
    sourceMappings: args.sourceMappings,
    functionBindings: args.functionBindings,
    ...releaseIdentity,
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
      sourceIntakePlan: args.sourceIntakePlan ?? null,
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

export async function createTenantPortalAppFromDefinition(args: CreateTenantPortalAppFromDefinitionArgs) {
  return createTenantPortalApp({
    blueprint: args.definition.blueprint,
    sourceMappings: args.definition.sourceMappings,
    functionBindings: args.definition.functionBindings,
    context: args.context,
    temporalClient: args.temporalClient,
    solutionId: args.definition.solutionId,
    solutionSlug: args.definition.solutionSlug,
    portalId: args.definition.portalId,
    accessPolicy: args.accessPolicy ?? null,
    connectorBindings: args.definition.connectorBindings,
    sourceIntakePlan: args.sourceIntakePlan ?? null,
    publishedAt: args.publishedAt ?? null,
  });
}

export async function instantiateTenantPortalAppForLocalHarnessOnly(
  args: InstantiateTenantPortalAppForLocalHarnessOnlyArgs,
) {
  const releaseIdentity = buildTenantPortalReleaseIdentityHashes({
    accessPolicy: args.accessPolicy ?? null,
    connectorBindings: args.connectorBindings ?? [],
    sourceIntakePlan: args.sourceIntakePlan ?? null,
  });
  const published = publishPortalBlueprint({
    blueprint: args.blueprint,
    sourceMappings: args.sourceMappings,
    functionBindings: args.functionBindings,
    ...releaseIdentity,
    publishedAt: args.publishedAt ?? null,
  });
  const instantiated = await instantiatePortalSolution({
    context: {
      ...args.context,
      portalId: args.portalId,
      releaseId: published.release.releaseId,
    },
    input: {
      solutionId: args.solutionId,
      solutionSlug: args.solutionSlug,
      portalId: args.portalId,
      blueprint: published.blueprint,
      blueprintRelease: published.release,
      sourceMappings: args.sourceMappings,
      functionBindings: args.functionBindings,
      connectorBindings: args.connectorBindings ?? [],
      sourceIntakePlan: args.sourceIntakePlan ?? null,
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

export async function instantiateTenantPortalAppDefinitionForLocalHarnessOnly(
  args: InstantiateTenantPortalAppDefinitionForLocalHarnessOnlyArgs,
) {
  return instantiateTenantPortalAppForLocalHarnessOnly({
    blueprint: args.definition.blueprint,
    sourceMappings: args.definition.sourceMappings,
    functionBindings: args.definition.functionBindings,
    context: args.context,
    store: args.store,
    solutionId: args.definition.solutionId,
    solutionSlug: args.definition.solutionSlug,
    portalId: args.definition.portalId,
    accessPolicy: args.accessPolicy ?? null,
    connectorBindings: args.definition.connectorBindings,
    sourceIntakePlan: args.sourceIntakePlan ?? null,
    primitiveRunStore: args.primitiveRunStore ?? null,
    publishedAt: args.publishedAt ?? null,
  });
}

export {
  buildTenantPortalAppNegationAudit,
  buildTenantPortalAppPackage,
  buildTenantPortalAppProvisioningPlan,
};
