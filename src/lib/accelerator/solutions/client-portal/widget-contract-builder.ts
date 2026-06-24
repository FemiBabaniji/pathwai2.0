import { listPortalBuilderBlocks, type PortalBlueprint } from "@/lib/accelerator/portal-builder";
import {
  buildPortalBlockRuntimeLanguage,
  type PortalBlockDataMappingMode,
  type PortalBlockRuntimeKind,
} from "@/lib/accelerator/portal-builder/block-runtime-language";
import { readNonEmptyString } from "./utils";

export function buildSourceIntakeWidgetContractsFromBlueprint(args: {
  blueprint: Pick<PortalBlueprint, "blockInstances">;
  blocks?: ReturnType<typeof listPortalBuilderBlocks>;
}) {
  const blockCatalog = new Map<string, ReturnType<typeof listPortalBuilderBlocks>[number]>((args.blocks ?? listPortalBuilderBlocks()).map((block) => [block.widgetId, block]));
  return args.blueprint.blockInstances.map((instance) => {
    const block = blockCatalog.get(instance.widgetId);
    const mappingMode = readNonEmptyString(instance.config.mappingMode) ?? block?.dataMappingContract.defaultMappingMode ?? "direct";
    const projectionPrimitiveId = instance.dataBinding?.projectionPrimitiveId ?? block?.projectionPrimitiveId ?? "";
    const runtimeKind = readNonEmptyString(instance.config.runtimeKind) ?? block?.runtimeKind ?? "descriptive_read_model";
    const sourceBindingKind = instance.dataBinding?.sourceBindingKind ?? block?.sourceBindingKinds[0] ?? "unbound";
    const runtimeLanguage = block ? buildPortalBlockRuntimeLanguage({
      actionPrimitiveIds: block.primitiveActionBindings.map((binding) => binding.primitiveId),
      mappingMode: readMappingMode(mappingMode),
      projectionPrimitiveId,
      runtimeKind: readRuntimeKind(runtimeKind),
      sourceBindingKind,
      widgetId: instance.widgetId,
    }) : null;
    return {
      blockId: instance.blockId,
      dataMappingPaths: block?.dataMappingContract.directPaths ?? [],
      instanceId: instance.instanceId,
      label: block?.label ?? instance.widgetId,
      mappingMode,
      projectionPrimitiveId,
      renderSurfaces: normalizeWidgetSurfaces(block?.allowedSurfaces ?? []),
      runtimeContractHash: runtimeLanguage?.language_hash ?? null,
      runtimeFieldPaths: block?.runtimeFieldPaths ?? [],
      instantiationQuestionGroups: block?.dataMappingContract.instantiationQuestionGroups ?? [],
      runtimeKind,
      runtimeSubblockIds: runtimeLanguage?.subblocks.map((subblock) => subblock.id) ?? [],
      runtimeSubblocks: runtimeLanguage?.subblocks.map((subblock) => ({
        id: subblock.id,
        tokenRoot: subblock.token_root,
      })) ?? [],
      sourceBindingKind,
      widgetId: instance.widgetId,
    };
  });
}

function normalizeWidgetSurfaces(surfaces: readonly string[]) {
  const canonical = new Set(surfaces.flatMap((surface) => {
    if (surface === "dropdown") return ["sidebar"];
    if (surface === "drilldown" || surface === "workspace") return ["workspace"];
    if (surface === "default" || surface === "compact") return ["compact"];
    if (surface === "sidebar") return ["sidebar"];
    return [];
  }));
  return (["compact", "sidebar", "workspace"] as const).filter((surface) => canonical.has(surface));
}

function readMappingMode(value: string): PortalBlockDataMappingMode {
  return value === "ai_enriched" ? "ai_enriched" : "direct";
}

function readRuntimeKind(value: string): PortalBlockRuntimeKind {
  return value === "action_workflow" ? "action_workflow" : "descriptive_read_model";
}
