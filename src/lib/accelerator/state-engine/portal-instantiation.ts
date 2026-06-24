import { runAcceleratorPrimitive, type AcceleratorPrimitiveRunStore, hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import { getAcceleratorWidgetAppManifest, type PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";
import { buildPortalBlockRuntimeLanguageManifest, type PortalBlockRuntimeLanguageManifest } from "@/lib/accelerator/portal-builder/block-runtime-language";
import type {
  AcceleratorPortalInstance,
  AcceleratorStateEngineContext,
  AcceleratorTenantPortalAppHierarchy,
  AcceleratorTenantPortalAppHierarchyBlock,
  AcceleratorTenantSharedWidgetSyncPolicy,
  AcceleratorTenantPortalAppRuntime,
  InstantiatePortalSolutionInput,
  InstantiatePortalSolutionOutput,
} from "./contracts";
import { buildTenantPortalMemberInstantiationSourceIntake } from "./portal-member-setup";
import { buildAcceleratorReleaseGraph } from "./release-graph";
import { assertStateEngineContext, buildStateEnginePrimitiveActor, buildStateEnginePrimitiveScope } from "./security";
import type { AcceleratorStateEngineStore } from "./store";
import { buildRuntimeStateTransition } from "./transitions";

export const MAX_SELECTED_PORTAL_USERS = 500;

export async function instantiatePortalSolution(args: {
  context: AcceleratorStateEngineContext;
  input: InstantiatePortalSolutionInput;
  store: AcceleratorStateEngineStore;
  primitiveRunStore?: AcceleratorPrimitiveRunStore | null;
}) {
  const context = assertStateEngineContext(args.context);
  const portalId = args.input.portalId ?? buildPortalId(args.input);
  const instantiatedAt = args.input.instantiatedAt ?? new Date().toISOString();
  const runtimeContext = { ...context, portalId, releaseId: args.input.blueprintRelease.releaseId };
  const accessPolicy = buildPortalInstanceAccessPolicy(args.input.accessPolicy);
  const contractLanguageManifest = buildPortalBlockRuntimeLanguageManifest({
    blockInstances: args.input.blueprint.blockInstances,
    functionBindings: args.input.functionBindings,
  });
  if (contractLanguageManifest.manifest_hash !== args.input.blueprintRelease.contractLanguageManifestHash) {
    throw new Error("Portal instantiation contract language manifest does not match the published release.");
  }

  return runAcceleratorPrimitive({
    primitiveId: "accelerator.portal.instantiate_solution",
    actor: buildStateEnginePrimitiveActor({ context: runtimeContext }),
    scope: buildStateEnginePrimitiveScope({ context: runtimeContext, portalId }),
    input: {
      solutionId: args.input.solutionId,
      solutionSlug: args.input.solutionSlug,
      portalId,
      blueprintId: args.input.blueprint.blueprintId,
      blueprintReleaseId: args.input.blueprintRelease.releaseId,
      contractLanguageManifestHash: contractLanguageManifest.manifest_hash,
      widgetRuntimeContractHashes: contractLanguageManifest.languages.map((language) => language.language_hash),
      sourceMappingIds: args.input.sourceMappings.map((mapping) => mapping.mappingId),
      connectorBindingIds: args.input.connectorBindings?.map((binding) => binding.bindingId) ?? [],
      accessMode: accessPolicy.mode,
      selectedUserCount: accessPolicy.selectedUserIds.length,
    },
    store: args.primitiveRunStore ?? null,
    recordingMode: "best_effort",
    idempotencyKey: [
      "accelerator.portal.instantiate_solution",
      context.tenantId,
      portalId,
      args.input.blueprintRelease.releaseId,
    ].join(":"),
    handler: async (_input, primitiveContext) => {
      const portalApp = buildTenantPortalAppRuntime({
        accessPolicy,
        input: args.input,
        portalId,
        contractLanguageManifest,
      });
      const portalInstance = buildPortalInstance({
        accessPolicy,
        appRuntime: portalApp,
        input: args.input,
        portalId,
        instantiatedAt,
        actorId: runtimeContext.tenantContext.userId,
      });
      const releaseGraph = buildAcceleratorReleaseGraph({ input: args.input, portalId, boundAt: instantiatedAt });
      const transition = buildRuntimeStateTransition({
        context: runtimeContext,
        transitionType: "portal.instantiated",
        portalId,
        primitiveRunId: primitiveContext.runId,
        occurredAt: instantiatedAt,
        metadata: {
          primitiveId: "accelerator.portal.instantiate_solution",
          contractLanguageManifestHash: contractLanguageManifest.manifest_hash,
          releaseGraphId: releaseGraph.releaseGraphId,
          solutionId: args.input.solutionId,
          widgetRuntimeContractHashes: contractLanguageManifest.languages.map((language) => language.language_hash),
          accessMode: portalInstance.accessPolicy.mode,
          selectedUserCount: portalInstance.selectedUserCount,
          loginSurface: portalInstance.accessPolicy.loginSurface,
          portalAppId: portalApp.appId,
          hierarchyBlockCount: portalApp.hierarchy.blockCount,
          hierarchySubblockCount: portalApp.hierarchy.subblockCount,
          sharedWidgetCount: portalApp.sharedWidgets.widgets.length,
          memberSetupSteps: portalApp.memberSetup.steps,
          memberSourceIntakePlanId: portalApp.memberSetup.sourceIntake?.intakePlanId ?? null,
          memberSourceIntakeRequired: Boolean(portalApp.memberSetup.sourceIntake),
        },
      });

      await args.store.recordPortalInstance(portalInstance);
      await args.store.recordReleaseGraph(releaseGraph);
      await args.store.recordRuntimeTransition(transition);

      return {
        schema: "accelerator.portal.instantiate_solution.output",
        portalApp,
        portalInstance,
        releaseGraph,
        transition,
        primitiveRunId: primitiveContext.runId,
      } satisfies InstantiatePortalSolutionOutput;
    },
  });
}

export function buildPortalInstanceAccessPolicy(
  policy?: InstantiatePortalSolutionInput["accessPolicy"] | null,
): AcceleratorPortalInstance["accessPolicy"] {
  if (!policy) {
    return {
      schema: "accelerator.portal_instance_access_policy",
      version: 1,
      mode: "relationship_tuples",
      loginSurface: "member_portal",
      allowTenantAdmins: true,
      selectedUserIds: [],
      requiredRelationship: {
        relation: "can_read",
        objectType: "portal_object",
      },
      createdFrom: "runtime_default",
    };
  }

  const selectedUserIds = [...new Set(policy.selectedUserIds.map((value) => value.trim()).filter(Boolean))];
  if (policy.mode === "selected_users" && selectedUserIds.length === 0) {
    throw new Error("Selected-user portal access requires at least one selected user id.");
  }
  if (selectedUserIds.length > MAX_SELECTED_PORTAL_USERS) {
    throw new Error(`Selected-user portal access is capped at ${MAX_SELECTED_PORTAL_USERS}; use relationship tuples for larger cohorts.`);
  }

  return {
    schema: "accelerator.portal_instance_access_policy",
    version: 1,
    mode: policy.mode,
    loginSurface: "member_portal",
    allowTenantAdmins: policy.allowTenantAdmins,
    selectedUserIds,
    requiredRelationship: policy.requiredRelationship,
    createdFrom: policy.createdFrom,
  };
}

function buildPortalInstance(args: {
  input: InstantiatePortalSolutionInput;
  portalId: string;
  instantiatedAt: string;
  actorId: string | null;
  accessPolicy: AcceleratorPortalInstance["accessPolicy"];
  appRuntime: AcceleratorTenantPortalAppRuntime;
}): AcceleratorPortalInstance {
  return {
    schema: "accelerator.portal_instance",
    version: 1,
    portalInstanceId: `portal_instance_${hashAcceleratorPrimitiveValue({
      tenantId: args.input.blueprintRelease.tenantId,
      portalId: args.portalId,
      releaseId: args.input.blueprintRelease.releaseId,
    }).slice(0, 32)}`,
    tenantId: args.input.blueprintRelease.tenantId,
    portalId: args.portalId,
    solutionId: args.input.solutionId,
    solutionSlug: args.input.solutionSlug,
    blueprintId: args.input.blueprint.blueprintId,
    blueprintReleaseId: args.input.blueprintRelease.releaseId,
    runtimeState: "instantiated",
    accessPolicy: args.accessPolicy,
    selectedUserCount: args.accessPolicy.selectedUserIds.length,
    appRuntime: args.appRuntime,
    instantiatedBy: args.actorId,
    instantiatedAt: args.instantiatedAt,
  };
}

export function buildTenantPortalAppRuntime(args: {
  accessPolicy: AcceleratorPortalInstance["accessPolicy"];
  contractLanguageManifest: PortalBlockRuntimeLanguageManifest;
  input: InstantiatePortalSolutionInput;
  portalId: string;
}): AcceleratorTenantPortalAppRuntime {
  const appId = `portal_app_${hashAcceleratorPrimitiveValue({
    tenantId: args.input.blueprintRelease.tenantId,
    portalId: args.portalId,
    releaseId: args.input.blueprintRelease.releaseId,
  }).slice(0, 32)}`;
  const hierarchy = buildTenantPortalAppHierarchy({
    appId,
    contractLanguageManifest: args.contractLanguageManifest,
    input: args.input,
    portalId: args.portalId,
  });
  return {
    schema: "accelerator.tenant_portal_app_runtime",
    version: 1,
    appId,
    tenantId: args.input.blueprintRelease.tenantId,
    solutionId: args.input.solutionId,
    solutionSlug: args.input.solutionSlug,
    blueprintId: args.input.blueprint.blueprintId,
    blueprintReleaseId: args.input.blueprintRelease.releaseId,
    contractLanguage: {
      manifestHash: args.contractLanguageManifest.manifest_hash,
      blockLanguageCount: args.contractLanguageManifest.languages.length,
      requiredSurfaces: ["compact", "sidebar", "workspace"],
    },
    hierarchy,
    login: {
      surface: "member_portal",
      accessPolicy: args.accessPolicy,
      selectedUserCount: args.accessPolicy.selectedUserIds.length,
    },
    memberSetup: {
      steps: ["login", "profile_form", "source_ingestion", "portal_setup", "widget_actions"],
      formPrimitive: "accelerator.request.create",
      ingestionPrimitive: "accelerator.source.capture",
      portalSetupPrimitive: "accelerator.portal.instantiate_solution",
      sourceIntake: buildTenantPortalMemberInstantiationSourceIntake({
        functionBindings: args.input.functionBindings,
        plan: args.input.sourceIntakePlan ?? null,
        portalId: args.portalId,
        releaseId: args.input.blueprintRelease.releaseId,
      }),
    },
    provisioning: {
      supportsManyPortalInstances: true,
      idempotencyScope: "tenant:portal:release",
      maxSelectedUsersPerBatch: MAX_SELECTED_PORTAL_USERS,
      releaseScoped: true,
    },
    security: {
      draftReadsAllowed: false,
      requiresRelationshipCheck: true,
      allowTenantAdmins: args.accessPolicy.allowTenantAdmins,
    },
    sharedWidgets: buildTenantSharedWidgetSyncPolicy(hierarchy),
  };
}

function buildTenantPortalAppHierarchy(args: {
  appId: string;
  contractLanguageManifest: PortalBlockRuntimeLanguageManifest;
  input: InstantiatePortalSolutionInput;
  portalId: string;
}): AcceleratorTenantPortalAppHierarchy {
  const languagesByInstance = new Map(args.contractLanguageManifest.languages.map((language) => [language.instanceId, language]));
  const pages = args.input.blueprint.pages.map((page) => {
    const blocks = args.input.blueprint.blockInstances
      .filter((block) => block.pageId === page.pageId)
      .map((block) => buildTenantPortalAppHierarchyBlock(block, languagesByInstance.get(block.instanceId)));
    return {
      pageId: page.pageId,
      title: page.title,
      route: page.route,
      layoutKind: page.layout.kind,
      blocks,
    };
  });
  const blocks = pages.flatMap((page) => page.blocks);
  return {
    schema: "accelerator.tenant_portal_app_hierarchy",
    version: 1,
    appId: args.appId,
    tenantId: args.input.blueprintRelease.tenantId,
    portalId: args.portalId,
    releaseId: args.input.blueprintRelease.releaseId,
    pages,
    blockCount: blocks.length,
    subblockCount: blocks.reduce((sum, block) => sum + block.subblocks.length, 0),
    sharedWidgetInstanceIds: blocks.filter((block) => block.sharedAcrossPortals).map((block) => block.instanceId),
  };
}

function buildTenantPortalAppHierarchyBlock(
  block: InstantiatePortalSolutionInput["blueprint"]["blockInstances"][number],
  language: PortalBlockRuntimeLanguageManifest["languages"][number] | undefined,
): AcceleratorTenantPortalAppHierarchyBlock {
  const manifest = getAcceleratorWidgetAppManifest(block.widgetId as PortfolioWidgetId);
  return {
    blockId: block.blockId,
    instanceId: block.instanceId,
    widgetId: block.widgetId,
    pageId: block.pageId,
    appCategory: manifest.category,
    appCategoryLabel: manifest.categoryLabel,
    surfaces: ["compact", "sidebar", "workspace"],
    dataRoots: manifest.contractLanguage.dataRoots,
    actionRoot: manifest.contractLanguage.actionRoot,
    sharedAcrossPortals: manifest.syncPolicy.sharedAcrossPortals,
    syncMode: manifest.syncPolicy.mode,
    contractLanguageHash: language?.language_hash ?? null,
    subblocks: (language?.subblocks ?? []).map((subblock) => ({
      subblockId: subblock.id,
      path: subblock.path,
      parent: subblock.parent,
      tokenRoot: subblock.token_root,
      cardinality: subblock.cardinality,
      renderTarget: subblock.render,
    })),
  };
}

function buildTenantSharedWidgetSyncPolicy(
  hierarchy: AcceleratorTenantPortalAppHierarchy,
): AcceleratorTenantSharedWidgetSyncPolicy {
  const sharedBlocks = hierarchy.pages.flatMap((page) => page.blocks).filter((block) => block.sharedAcrossPortals);
  const widgets = [...new Set(sharedBlocks.map((block) => block.widgetId))].map((widgetId) => {
    const blocks = sharedBlocks.filter((block) => block.widgetId === widgetId);
    return {
      widgetId,
      instanceIds: blocks.map((block) => block.instanceId),
      audienceFilterRequired: true,
      updateMode: blocks[0]?.syncMode ?? "synced",
      sourceRoots: blocks[0]?.dataRoots ?? [],
    };
  });
  return {
    schema: "accelerator.tenant_shared_widget_sync_policy",
    version: 1,
    strategy: "shared_content_to_portal_projection",
    releaseScoped: true,
    widgets,
    routes: ["content.publish", "audience.filter", "projection.materialize", "read_receipt.record"],
  };
}

function buildPortalId(input: InstantiatePortalSolutionInput) {
  return `portal_${hashAcceleratorPrimitiveValue({
    tenantId: input.blueprintRelease.tenantId,
    solutionId: input.solutionId,
    releaseId: input.blueprintRelease.releaseId,
  }).slice(0, 32)}`;
}
