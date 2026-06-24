import {
  getPortfolioWidgetSystemRegistration,
  listPortfolioWidgetSystemRegistrations,
} from "@/lib/accelerator/portfolio/widget-system";
import {
  getAcceleratorWidgetProjectionContract,
  listAcceleratorWidgetProjectionContracts,
  type AcceleratorWidgetPrimitiveActionBinding,
  type AcceleratorWidgetProjectionSurface,
  type AcceleratorWidgetSourceBindingKind,
  type AcceleratorWidgetVisibilityRuleKind,
} from "@/lib/accelerator/portfolio/widget-projection-contracts";
import type { AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import { getAcceleratorPortfolioModuleBehavior } from "@/lib/accelerator/portfolio/module-behavior";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";
import type {
  AcceleratorWidgetAppCategory,
  AcceleratorWidgetAppManifest,
} from "@/lib/accelerator/portfolio/widget-app-manifest";
import {
  buildPortalBuilderInstantiationQuestionGroups,
  type PortalBuilderBlockInstantiationQuestionGroup,
} from "./question-contracts";
import { getPortalBuilderInstantiationQuestionGroupDefinitions } from "./question-contract-definitions";

export const ACCELERATOR_PORTAL_BUILDER_BLOCK_SCHEMA = "accelerator.portal_builder.block";
export const ACCELERATOR_PORTAL_BUILDER_BLOCK_VERSION = 1;

export type PortalBuilderBlockVisibilityRule = {
  ruleKind: AcceleratorWidgetVisibilityRuleKind;
  path: string;
  operator: "equals" | "not_empty" | "fresh" | "has_permission";
  value: string | number | boolean | null;
};

export type PortalBuilderBlockRuntimeKind = "action_workflow" | "descriptive_read_model";
export type PortalBuilderBlockDataMappingMode = "ai_enriched" | "direct";

export type PortalBuilderBlockUiContract = {
  renderBoundary: "react_component_registry";
  allowedSurfaces: readonly AcceleratorWidgetProjectionSurface[];
  surfaceConfigurations: readonly PortalBuilderBlockSurfaceConfiguration[];
  shell: {
    desktopBand: string;
    mobileColumnSpan: 1 | 2;
    mobilePriority: number | null;
  };
  openBehavior: "drilldown" | "none" | "workspace";
  supportsExpandedSurface: boolean;
  workspaceRoute: string | null;
};

export type PortalBuilderBlockLogicContract = {
  ownsCanonicalData: false;
  projectionPrimitiveId: string;
  runtimeKind: PortalBuilderBlockRuntimeKind;
  primitiveActionBindings: readonly AcceleratorWidgetPrimitiveActionBinding[];
};

export type PortalBuilderBlockVariationContract = {
  defaultSurfaceTitle: string;
  dropdownSurfaceTitle: string | null;
  drilldownSurfaceTitle: string | null;
  layoutSlot: string;
};

export type PortalBuilderBlockDataMappingContract = {
  availableMappingModes: readonly PortalBuilderBlockDataMappingMode[];
  defaultMappingMode: PortalBuilderBlockDataMappingMode;
  sourceBindingKinds: readonly AcceleratorWidgetSourceBindingKind[];
  directPaths: readonly string[];
  instantiationQuestionGroups: readonly PortalBuilderBlockInstantiationQuestionGroup[];
  aiEnrichmentAllowed: boolean;
  aiEnrichmentPaths: readonly string[];
};

export type PortalBuilderBlockSurfaceConfiguration = {
  instantiationQuestionGroups: readonly PortalBuilderBlockInstantiationQuestionGroup[];
  renderSurface: AcceleratorWidgetProjectionSurface;
  title: string;
  widgetSurface: "compact" | "sidebar" | "workspace";
};

export type PortalBuilderBlock = {
  schema: typeof ACCELERATOR_PORTAL_BUILDER_BLOCK_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_BUILDER_BLOCK_VERSION;
  blockId: string;
  widgetId: PortfolioWidgetId;
  label: string;
  category: string;
  appCategory: AcceleratorWidgetAppCategory;
  appCategoryLabel: string;
  appManifest: AcceleratorWidgetAppManifest;
  projectionPrimitiveId: string;
  supportedObjectClasses: readonly AcceleratorPortalObjectClass[];
  sourceBindingKinds: readonly AcceleratorWidgetSourceBindingKind[];
  primitiveActionBindings: readonly AcceleratorWidgetPrimitiveActionBinding[];
  visibilityRuleKinds: readonly AcceleratorWidgetVisibilityRuleKind[];
  defaultVisibilityRules: readonly PortalBuilderBlockVisibilityRule[];
  builderConfigSchema: string;
  allowedSurfaces: readonly AcceleratorWidgetProjectionSurface[];
  renderBoundary: "react_component_registry";
  ownsCanonicalData: false;
  openBehavior: "drilldown" | "none" | "workspace";
  runtimeKind: PortalBuilderBlockRuntimeKind;
  runtimeFieldPaths: readonly string[];
  supportsExpandedSurface: boolean;
  workspaceRoute: string | null;
  uiContract: PortalBuilderBlockUiContract;
  surfaceConfigurations: readonly PortalBuilderBlockSurfaceConfiguration[];
  logicContract: PortalBuilderBlockLogicContract;
  variationContract: PortalBuilderBlockVariationContract;
  dataMappingContract: PortalBuilderBlockDataMappingContract;
};

export function listPortalBuilderBlocks(): PortalBuilderBlock[] {
  const projectionContractsByWidget = new Map(
    listAcceleratorWidgetProjectionContracts().map((contract) => [contract.widgetId, contract]),
  );

  return listPortfolioWidgetSystemRegistrations().map((registration) => buildPortalBuilderBlock({
    projection: projectionContractsByWidget.get(registration.id),
    registration,
  }));
}

function buildPortalBuilderBlock({
  projection,
  registration,
}: {
  projection?: ProjectionContract;
  registration: WidgetRegistration;
}): PortalBuilderBlock {
  if (!projection) {
    throw new Error(`Missing widget projection contract for builder block ${registration.id}.`);
  }
  const behavior = getAcceleratorPortfolioModuleBehavior(registration.id);
  const instantiationQuestionGroups = buildPortalBuilderInstantiationQuestionGroups({
    groups: getPortalBuilderInstantiationQuestionGroupDefinitions(registration.id),
    widgetId: registration.id,
  });
  const surfaceConfigurations = buildSurfaceConfigurations({
    allowedSurfaces: projection.renderContract.allowedSurfaces,
    instantiationQuestionGroups,
    surfaces: registration.definition.surfaces,
  });
  const runtimeKind = runtimeKindForWidget(registration.id);

  return {
      schema: ACCELERATOR_PORTAL_BUILDER_BLOCK_SCHEMA,
      version: ACCELERATOR_PORTAL_BUILDER_BLOCK_VERSION,
      blockId: `portal_builder.block.${registration.id}`,
      widgetId: registration.id,
      label: registration.name,
      category: registration.category,
      appCategory: projection.appContract.category,
      appCategoryLabel: projection.appContract.categoryLabel,
      appManifest: projection.appContract,
      projectionPrimitiveId: projection.primitiveId,
      supportedObjectClasses: projection.builderContract.supportedObjectClasses,
      sourceBindingKinds: projection.builderContract.sourceBindingKinds,
      primitiveActionBindings: projection.builderContract.primitiveActionBindings,
      visibilityRuleKinds: projection.builderContract.visibilityRuleKinds,
      defaultVisibilityRules: buildDefaultVisibilityRules(projection.builderContract.supportedObjectClasses),
      builderConfigSchema: projection.builderContract.builderConfigSchema,
      allowedSurfaces: projection.renderContract.allowedSurfaces,
      renderBoundary: projection.renderContract.renderBoundary,
      ownsCanonicalData: projection.renderContract.ownsCanonicalData,
      openBehavior: behavior.openBehavior,
    runtimeKind,
      runtimeFieldPaths: projection.dataContract.reads,
      supportsExpandedSurface: behavior.supportsExpandedSurface,
      workspaceRoute: behavior.workspaceRoute,
    uiContract: buildBlockUiContract({ behavior, projection, registration, surfaceConfigurations }),
      surfaceConfigurations,
      logicContract: {
        ownsCanonicalData: projection.renderContract.ownsCanonicalData,
        projectionPrimitiveId: projection.primitiveId,
        runtimeKind,
        primitiveActionBindings: projection.builderContract.primitiveActionBindings,
      },
      variationContract: {
        defaultSurfaceTitle: registration.definition.surfaces.default.title,
        dropdownSurfaceTitle: registration.definition.surfaces.dropdown?.title ?? null,
        drilldownSurfaceTitle: registration.definition.surfaces.drilldown?.title ?? null,
        layoutSlot: registration.definition.layoutSlot,
      },
      dataMappingContract: buildBlockDataMappingContract({ instantiationQuestionGroups, projection, registration }),
  };
}

type ProjectionContract = ReturnType<typeof listAcceleratorWidgetProjectionContracts>[number];
type WidgetRegistration = ReturnType<typeof listPortfolioWidgetSystemRegistrations>[number];

function buildBlockUiContract({
  behavior,
  projection,
  registration,
  surfaceConfigurations,
}: {
  behavior: ReturnType<typeof getAcceleratorPortfolioModuleBehavior>;
  projection: ProjectionContract;
  registration: WidgetRegistration;
  surfaceConfigurations: readonly PortalBuilderBlockSurfaceConfiguration[];
}): PortalBuilderBlockUiContract {
  return {
    renderBoundary: projection.renderContract.renderBoundary,
    allowedSurfaces: projection.renderContract.allowedSurfaces,
    surfaceConfigurations,
    shell: {
      desktopBand: registration.shell.desktopBand,
      mobileColumnSpan: registration.module.mobile.columnSpan,
      mobilePriority: registration.module.mobile.priority,
    },
    openBehavior: behavior.openBehavior,
    supportsExpandedSurface: behavior.supportsExpandedSurface,
    workspaceRoute: behavior.workspaceRoute,
  };
}

function buildBlockDataMappingContract({
  instantiationQuestionGroups,
  projection,
  registration,
}: {
  instantiationQuestionGroups: readonly PortalBuilderBlockInstantiationQuestionGroup[];
  projection: ProjectionContract;
  registration: WidgetRegistration;
}): PortalBuilderBlockDataMappingContract {
  return {
    availableMappingModes: registration.backend.supportsAiEnrichment ? ["direct", "ai_enriched"] : ["direct"],
    defaultMappingMode: "direct",
    sourceBindingKinds: projection.builderContract.sourceBindingKinds,
    directPaths: registration.dataBindings.portalDataPackPaths,
    instantiationQuestionGroups,
    aiEnrichmentAllowed: registration.backend.supportsAiEnrichment,
    aiEnrichmentPaths: registration.backend.supportsAiEnrichment ? registration.dataBindings.controllerEditablePaths : [],
  };
}

function buildSurfaceConfigurations(args: {
  allowedSurfaces: readonly AcceleratorWidgetProjectionSurface[];
  instantiationQuestionGroups: readonly PortalBuilderBlockInstantiationQuestionGroup[];
  surfaces: Record<string, { title: string }>;
}): PortalBuilderBlockSurfaceConfiguration[] {
  return args.allowedSurfaces.map((renderSurface) => {
    const widgetSurface = widgetSurfaceForRenderSurface(renderSurface);
    return {
      instantiationQuestionGroups: args.instantiationQuestionGroups.filter((group) => group.surface === widgetSurface),
      renderSurface,
      title: args.surfaces[definitionSurfaceForRenderSurface(renderSurface)]?.title
        ?? titleFromSurface(renderSurface),
      widgetSurface,
    };
  });
}

function widgetSurfaceForRenderSurface(
  surface: AcceleratorWidgetProjectionSurface,
): PortalBuilderBlockSurfaceConfiguration["widgetSurface"] {
  if (surface === "dropdown") return "sidebar";
  if (surface === "drilldown" || surface === "workspace") return "workspace";
  return "compact";
}

function definitionSurfaceForRenderSurface(surface: AcceleratorWidgetProjectionSurface) {
  if (surface === "dropdown") return "dropdown";
  if (surface === "drilldown" || surface === "workspace") return "drilldown";
  return "default";
}

function titleFromSurface(surface: AcceleratorWidgetProjectionSurface) {
  return surface.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

export function getPortalBuilderBlock(widgetId: PortfolioWidgetId) {
  const registration = getPortfolioWidgetSystemRegistration(widgetId);
  const projection = getAcceleratorWidgetProjectionContract(widgetId);
  if (!projection) return null;

  return listPortalBuilderBlocks()
    .find((block) => block.widgetId === registration.id)
    ?? null;
}

export function assertPortalBuilderBlockProjectionCoverage() {
  const blocks = listPortalBuilderBlocks();
  const missing = blocks.filter((block) => !getAcceleratorWidgetProjectionContract(block.widgetId));
  if (missing.length > 0) {
    throw new Error(`Builder blocks missing projection contracts: ${missing.map((block) => block.widgetId).join(", ")}`);
  }
  return blocks;
}

export function assertPortalBuilderBlockRenderOnly(block: PortalBuilderBlock) {
  if (block.ownsCanonicalData) {
    throw new Error(`Builder block ${block.blockId} cannot own canonical data.`);
  }
  return block;
}

function buildDefaultVisibilityRules(
  objectClasses: readonly AcceleratorPortalObjectClass[],
): PortalBuilderBlockVisibilityRule[] {
  return [{
    ruleKind: "object_class",
    path: "object.objectClass",
    operator: "equals",
    value: objectClasses[0] ?? "member",
  }, {
    ruleKind: "projection_freshness",
    path: "projection.status",
    operator: "fresh",
    value: true,
  }];
}

function runtimeKindForWidget(widgetId: PortfolioWidgetId): PortalBuilderBlockRuntimeKind {
  if (
    widgetId === "readiness_scorecard"
    || widgetId === "media_kit"
    || widgetId === "tasks_list"
    || widgetId === "announcements_feed"
    || widgetId === "documents"
    || widgetId === "latest_activity"
    || widgetId === "open_to"
  ) {
    return "action_workflow";
  }

  return "descriptive_read_model";
}
