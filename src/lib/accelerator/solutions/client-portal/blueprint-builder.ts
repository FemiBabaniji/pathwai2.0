import { type AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import { buildDefaultPortalBlueprint, listPortalBuilderBlocks, type PortalBlockInstance, type PortalBlueprint, type PortalBlueprintKind, type PortalBuilderBlock, type PortalFunctionBinding, type PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import { resolveMemberInstantiationWidgetBindingKind } from "./source-mapping-builder";
import { titleFromSlug } from "./utils";

export function buildClientPortalBlueprint(args: {
  tenantId: string;
  solutionType: PortalBlueprintKind;
  objectClass: AcceleratorPortalObjectClass;
  solutionSlug: string;
  blocks: ReturnType<typeof listPortalBuilderBlocks>;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  generatedAt: string;
}): PortalBlueprint {
  const base = buildDefaultPortalBlueprint({
    tenantId: args.tenantId,
    kind: args.solutionType,
    generatedAt: args.generatedAt,
  });
  const page = base.pages[0];
  const pageId = page?.pageId ?? `${args.solutionType}.page.home`;
  return {
    ...base,
    blueprintId: `${args.solutionType}.${args.solutionSlug}`,
    objectClass: args.objectClass,
    pages: page ? [{
      ...page,
      title: titleFromSlug(args.solutionSlug),
    }] : base.pages,
    blockInstances: args.blocks.map((block) => buildClientPortalBlockInstance({
      block,
      objectClass: args.objectClass,
      pageId,
      sourceMappings: args.sourceMappings,
      solutionType: args.solutionType,
    })),
    sourceMappingIds: args.sourceMappings.map((mapping) => mapping.mappingId),
    functionBindingIds: args.functionBindings.map((binding) => binding.bindingId),
    draftUpdatedAt: args.generatedAt,
  };
}

function buildClientPortalBlockInstance(args: {
  block: ReturnType<typeof listPortalBuilderBlocks>[number];
  objectClass: AcceleratorPortalObjectClass;
  pageId: string;
  sourceMappings: readonly PortalSourceMapping[];
  solutionType: PortalBlueprintKind;
}): PortalBlockInstance {
  const block = args.block;
  const sourceBindingKind = resolveBlockSourceBindingKind({
    block,
    sourceMappings: args.sourceMappings,
  });
  return {
    instanceId: `${args.solutionType}.block.${block.widgetId}`,
    blockId: block.blockId,
    widgetId: block.widgetId,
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
      sourceBindingKind,
      releaseScoped: true,
    },
    visibility: {
      previewRoles: ["operator", "client", "external_ai"],
      hiddenWhenProjectionMissing: true,
    },
  };
}

export function selectClientPortalBlocks(
  selectedWidgetIds: readonly string[] | null,
  objectClass: AcceleratorPortalObjectClass,
  solutionType: PortalBlueprintKind,
) {
  const available = listPortalBuilderBlocks()
    .filter((block) => block.supportedObjectClasses.includes(objectClass));

  void solutionType;
  if (selectedWidgetIds === null) return [];

  const selected = selectedWidgetIds.map((value) => value.trim()).filter(Boolean);
  if (selected.length === 0) return [];

  const availableIds = new Set<string>(available.map((block) => block.widgetId));
  const invalid = selected.filter((widgetId) => !availableIds.has(widgetId));
  if (invalid.length > 0) {
    throw new Error(`Unsupported ${objectClass} portal widget ids: ${invalid.join(", ")}`);
  }

  const blocksByWidgetId = new Map<string, typeof available[number]>(available.map((block) => [block.widgetId, block]));
  return selected.map((widgetId) => blocksByWidgetId.get(widgetId)).filter((block): block is typeof available[number] => Boolean(block));
}

function resolveBlockSourceBindingKind(args: {
  block: PortalBuilderBlock;
  sourceMappings: readonly PortalSourceMapping[];
}) {
  const explicitMapping = args.sourceMappings.find((mapping) => args.block.sourceBindingKinds.some((kind) => kind === mapping.sourceKind));
  if (explicitMapping) return explicitMapping.sourceKind;
  return resolveMemberInstantiationWidgetBindingKind(args.block);
}
