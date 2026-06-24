import { type AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import { assertPortalBuilderBlockRenderOnly, buildPortalFunctionBindingsForBlock, listPortalBuilderBlocks, type PortalBlockInstance } from "@/lib/accelerator/portal-builder";
import { selectClientPortalBlocks } from "./blueprint-builder";
import { resolveMemberInstantiationWidgetBindingKind } from "./source-mapping-builder";
import { readNonEmptyString } from "./utils";
import type { ClientPortalDraftEditorUpdateArgs } from "./draft-update-types";
import type { ClientPortalSolutionDraft } from "./types";

export function resolveEditorBlockInstances(args: {
  args: ClientPortalDraftEditorUpdateArgs;
  base: ClientPortalSolutionDraft;
  blocks: ReturnType<typeof selectClientPortalBlocks>;
}) {
  return args.args.update.blockInstances
    ? normalizeEditorBlockInstances({
        instances: args.args.update.blockInstances,
        blocks: args.blocks,
        objectClass: args.args.draft.objectClass,
        pageId: args.base.blueprint.pages[0]?.pageId ?? `${args.args.draft.solutionType}.page.home`,
      })
    : args.base.blueprint.blockInstances;
}

export function buildEditorFunctionBindings(
  blocks: ReturnType<typeof selectClientPortalBlocks>,
  objectClass: AcceleratorPortalObjectClass,
) {
  return blocks
    .flatMap(buildPortalFunctionBindingsForBlock)
    .filter((binding) => binding.allowedObjectClasses.includes(objectClass));
}

function normalizeEditorBlockInstances(args: {
  instances: readonly PortalBlockInstance[];
  blocks: ReturnType<typeof listPortalBuilderBlocks>;
  objectClass: AcceleratorPortalObjectClass;
  pageId: string;
}) {
  const blocksById = new Map(args.blocks.map((block) => [block.blockId, block]));
  return args.instances.map((instance) => {
    const block = blocksById.get(instance.blockId);
    if (!block) {
      throw new Error(`Unsupported ${args.objectClass} portal block instance: ${instance.blockId}`);
    }
    assertPortalBuilderBlockRenderOnly(block);
    if (!block.supportedObjectClasses.includes(args.objectClass)) {
      throw new Error(`Block ${block.blockId} does not support ${args.objectClass} objects.`);
    }
    if (instance.widgetId !== block.widgetId) {
      throw new Error(`Block ${block.blockId} widget id mismatch.`);
    }

    return {
      ...instance,
      pageId: instance.pageId || args.pageId,
      config: {
        actionPrimitiveIds: block.primitiveActionBindings.map((binding) => binding.primitiveId),
        mappingMode: block.dataMappingContract.defaultMappingMode,
        ...instance.config,
        objectClass: args.objectClass,
        runtimeKind: readNonEmptyString(instance.config.runtimeKind) ?? block.runtimeKind,
      },
      dataBinding: instance.dataBinding
        ? {
            ...instance.dataBinding,
            objectClass: args.objectClass,
            releaseScoped: true,
          }
        : {
            projectionPrimitiveId: block.projectionPrimitiveId,
            objectClass: args.objectClass,
            sourceBindingKind: resolveMemberInstantiationWidgetBindingKind(block),
            releaseScoped: true,
          },
    } satisfies PortalBlockInstance;
  });
}
