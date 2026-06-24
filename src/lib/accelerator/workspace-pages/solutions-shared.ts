import { listPortalBuilderBlocks } from "@/lib/accelerator/portal-builder/blocks";
import type {
  AcceleratorSolutionsWorkspaceBackendState,
  AcceleratorSolutionsWorkspaceClientPortalState,
} from "./solutions-client-contracts";

export type {
  AcceleratorSolutionsWorkspaceBackendState,
  AcceleratorSolutionsWorkspaceClientPortalState,
} from "./solutions-client-contracts";

export function buildSolutionsWorkspaceBackendState(args: {
  configured: boolean;
  error?: string | null;
}): AcceleratorSolutionsWorkspaceBackendState {
  return {
    apiBasePath: "/api/admin/accelerator/solutions",
    configured: args.configured,
    error: args.error ?? null,
    primitiveMap: [
      { endpoint: "/api/admin/accelerator/solutions", method: "GET", primitive: "accelerator.solution.list" },
      { endpoint: "/api/admin/accelerator/solutions", method: "POST", primitive: "accelerator.solution.create_draft" },
      { endpoint: "/api/admin/accelerator/tenants", method: "POST", primitive: "accelerator.tenant.create_demo" },
      {
        endpoint: "/api/admin/accelerator/solutions/[solutionSlug]",
        method: "PATCH",
        primitive: "accelerator.portal.block.configure -> accelerator.portal.blueprint_update",
      },
      { endpoint: "/api/admin/accelerator/solutions/[solutionSlug]/connectors", method: "POST", primitive: "accelerator.solution.bind_connector" },
      { endpoint: "/api/admin/accelerator/solutions/[solutionSlug]/validate", method: "POST", primitive: "accelerator.solution.define_metrics" },
      {
        endpoint: "/api/admin/accelerator/solutions/[solutionSlug]/publish",
        method: "POST",
        primitive: "accelerator.solution.publish_release -> accelerator.portal.instantiate_solution",
      },
    ],
    tenantApiPath: "/api/admin/accelerator/tenants",
  };
}

export function buildAvailableWidgetRows(): AcceleratorSolutionsWorkspaceClientPortalState["availableWidgets"] {
  return listPortalBuilderBlocks().map((block) => ({
    allowedSurfaces: block.allowedSurfaces,
    appCategory: block.appCategory,
    appCategoryLabel: block.appCategoryLabel,
    appManifest: block.appManifest,
    blockId: block.blockId,
    builderConfigSchema: block.builderConfigSchema,
    category: block.category,
    dataMappingContract: block.dataMappingContract,
    label: block.label,
    logicContract: {
      ownsCanonicalData: block.logicContract.ownsCanonicalData,
      primitiveActionBindings: block.logicContract.primitiveActionBindings.map((binding) => ({
        actionId: binding.actionId,
        businessFunctionId: binding.businessFunctionId,
        primitiveId: binding.primitiveId,
      })),
      projectionPrimitiveId: block.logicContract.projectionPrimitiveId,
      runtimeKind: block.logicContract.runtimeKind,
    },
    ownsCanonicalData: block.ownsCanonicalData,
    primitiveActionBindings: block.primitiveActionBindings.map((binding) => ({
      actionId: binding.actionId,
      businessFunctionId: binding.businessFunctionId,
      primitiveId: binding.primitiveId,
    })),
    projectionPrimitiveId: block.projectionPrimitiveId,
    renderBoundary: block.renderBoundary,
    openBehavior: block.openBehavior,
    runtimeFieldPaths: block.runtimeFieldPaths,
    runtimeKind: block.runtimeKind,
    sourceBindingKinds: block.sourceBindingKinds,
    surfaceConfigurations: block.surfaceConfigurations,
    supportsExpandedSurface: block.supportsExpandedSurface,
    supportedObjectClasses: block.supportedObjectClasses,
    uiContract: block.uiContract,
    variationContract: block.variationContract,
    workspaceRoute: block.workspaceRoute,
    widgetId: block.widgetId,
  }));
}
