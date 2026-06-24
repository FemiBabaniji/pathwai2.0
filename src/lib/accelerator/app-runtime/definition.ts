import type { AcceleratorPortalObjectClass, AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import {
  buildDefaultPortalBlueprint,
  buildPortalFunctionBindingsForBlock,
  buildPortalSourceMapping,
  type PortalBlockInstance,
  type PortalBlueprint,
  type PortalBlueprintKind,
  type PortalFunctionBinding,
  type PortalSourceMapping,
} from "@/lib/accelerator/portal-builder";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import {
  assertAcceleratorWidgetPlatformRegistry,
  type AcceleratorWidgetPlatformRegistryAudit,
  type AcceleratorWidgetPlatformRegistryEntry,
} from "@/lib/accelerator/widget-platform";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema-core";

export type TenantPortalAppDefinition = {
  schema: "accelerator.tenant_portal_app_definition";
  version: 1;
  tenantId: string;
  solutionId: string;
  solutionSlug: string;
  portalId: string;
  portalKind: PortalBlueprintKind;
  objectClass: AcceleratorPortalObjectClass;
  selectedWidgetIds: readonly PortfolioWidgetId[];
  selectedWidgets: readonly AcceleratorWidgetPlatformRegistryEntry[];
  blueprint: PortalBlueprint;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  connectorBindings: readonly AcceleratorConnectorBindingInput[];
  registryAudit: AcceleratorWidgetPlatformRegistryAudit;
};

export type DefineTenantPortalAppInput = {
  tenantId: string;
  solutionId: string;
  solutionSlug: string;
  portalId: string;
  portalKind: PortalBlueprintKind;
  widgetIds: readonly PortfolioWidgetId[];
  objectClass?: AcceleratorPortalObjectClass | null;
  sourceKinds?: readonly AcceleratorSourceKind[] | null;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  generatedAt?: string | null;
};

export function defineTenantPortalApp(input: DefineTenantPortalAppInput): TenantPortalAppDefinition {
  const registry = assertAcceleratorWidgetPlatformRegistry();
  const baseBlueprint = buildDefaultPortalBlueprint({
    tenantId: input.tenantId,
    kind: input.portalKind,
    generatedAt: input.generatedAt ?? null,
  });
  const objectClass = input.objectClass ?? baseBlueprint.objectClass;
  const selectedWidgets = selectWidgetEntries(registry.entries, input.widgetIds, objectClass);
  const sourceKinds: readonly AcceleratorSourceKind[] = input.sourceKinds?.length ? input.sourceKinds : [];
  if (sourceKinds.length === 0) {
    throw new Error("Tenant portal app definition requires at least one explicit data source.");
  }
  const sourceMappings = sourceKinds.map((sourceKind) => buildPortalSourceMapping({
    tenantId: input.tenantId,
    portalId: input.portalId,
    sourceKind,
    objectClass,
  }));
  const blueprint = buildDefinitionBlueprint({
    baseBlueprint,
    objectClass,
    selectedWidgets,
    sourceMappingIds: sourceMappings.map((mapping) => mapping.mappingId),
  });
  const functionBindings = selectedWidgets
    .map((entry) => entry.portalBuilderBlock)
    .flatMap(buildPortalFunctionBindingsForBlock)
    .filter((binding) => binding.allowedObjectClasses.includes(objectClass));

  return {
    schema: "accelerator.tenant_portal_app_definition",
    version: 1,
    tenantId: input.tenantId,
    solutionId: input.solutionId,
    solutionSlug: input.solutionSlug,
    portalId: input.portalId,
    portalKind: input.portalKind,
    objectClass,
    selectedWidgetIds: selectedWidgets.map((entry) => entry.widgetId),
    selectedWidgets,
    blueprint,
    sourceMappings,
    functionBindings,
    connectorBindings: input.connectorBindings ?? [],
    registryAudit: registry.audit,
  };
}

function selectWidgetEntries(
  entries: readonly AcceleratorWidgetPlatformRegistryEntry[],
  widgetIds: readonly PortfolioWidgetId[],
  objectClass: AcceleratorPortalObjectClass,
) {
  const uniqueWidgetIds = [...new Set(widgetIds)];
  if (uniqueWidgetIds.length === 0) {
    throw new Error("Tenant portal app definition requires at least one widget.");
  }

  return uniqueWidgetIds.map((widgetId) => {
    const entry = entries.find((candidate) => candidate.widgetId === widgetId);
    if (!entry) throw new Error(`Unknown widget ${widgetId}.`);
    if (!entry.portalBuilderBlock.supportedObjectClasses.includes(objectClass)) {
      throw new Error(`Widget ${widgetId} does not support object class ${objectClass}.`);
    }
    return entry;
  });
}

function buildDefinitionBlueprint(args: {
  baseBlueprint: PortalBlueprint;
  objectClass: AcceleratorPortalObjectClass;
  selectedWidgets: readonly AcceleratorWidgetPlatformRegistryEntry[];
  sourceMappingIds: readonly string[];
}): PortalBlueprint {
  const pageId = args.baseBlueprint.pages[0]?.pageId ?? `${args.baseBlueprint.portalKind}.page.home`;
  const existingWidgetIds = new Set(args.baseBlueprint.blockInstances.map((block) => block.widgetId));
  const selectedInstances = args.selectedWidgets
    .filter((entry) => !existingWidgetIds.has(entry.widgetId))
    .map((entry) => buildDefinitionBlockInstance({
      entry,
      objectClass: args.objectClass,
      pageId,
      portalKind: args.baseBlueprint.portalKind,
    }));

  return {
    ...args.baseBlueprint,
    objectClass: args.objectClass,
    blockInstances: [
      ...args.baseBlueprint.blockInstances.filter((instance) => (
        args.selectedWidgets.some((entry) => entry.widgetId === instance.widgetId)
      )),
      ...selectedInstances,
    ],
    sourceMappingIds: args.sourceMappingIds,
    draftUpdatedAt: args.baseBlueprint.draftUpdatedAt,
  };
}

function buildDefinitionBlockInstance(args: {
  entry: AcceleratorWidgetPlatformRegistryEntry;
  objectClass: AcceleratorPortalObjectClass;
  pageId: string;
  portalKind: PortalBlueprintKind;
}): PortalBlockInstance {
  const block = args.entry.portalBuilderBlock;
  return {
    instanceId: `${args.portalKind}.block.${args.entry.widgetId}`,
    blockId: block.blockId,
    widgetId: args.entry.widgetId,
    pageId: args.pageId,
    config: {
      actionPrimitiveIds: block.primitiveActionBindings.map((binding) => binding.primitiveId),
      mappingMode: block.dataMappingContract.defaultMappingMode,
      objectClass: args.objectClass,
      runtimeKind: block.runtimeKind,
      sourceBindings: block.sourceBindingKinds.slice(0, 2),
    },
    style: {
      density: "compact",
      tone: "neutral",
      chrome: "standard",
      sizePreset: "medium",
    },
    dataBinding: {
      projectionPrimitiveId: block.projectionPrimitiveId,
      objectClass: args.objectClass,
      sourceBindingKind: block.sourceBindingKinds[0] ?? "unbound",
      releaseScoped: true,
    },
    visibility: {
      previewRoles: ["operator", "member", "client", "external_ai"],
      hiddenWhenProjectionMissing: true,
    },
  };
}
