import {
  buildDefaultPortalBlueprint,
  previewPortalBlueprint,
  type PortalBuilderPreviewRun,
  type PortalBlueprint,
} from "@/lib/accelerator/portal-builder";
import { listPortalBuilderBlocks } from "@/lib/accelerator/portal-builder/blocks";
import type { OperatorSolutionArchetypeId, OperatorSolutionDesignSession } from "./scaffold";

export const ACCELERATOR_SOLUTION_BLUEPRINT_TEMPLATE_SCHEMA = "accelerator.operator_solution.blueprint_template";
export const ACCELERATOR_SOLUTION_BLUEPRINT_TEMPLATE_VERSION = 1;

export type OperatorSolutionBlueprintTemplate = {
  schema: typeof ACCELERATOR_SOLUTION_BLUEPRINT_TEMPLATE_SCHEMA;
  version: typeof ACCELERATOR_SOLUTION_BLUEPRINT_TEMPLATE_VERSION;
  templateId: string;
  archetypeId: OperatorSolutionArchetypeId;
  label: string;
  blueprint: PortalBlueprint;
  blockConfiguration: readonly {
    widgetId: string;
    blockId: string;
    objectClass: OperatorSolutionDesignSession["objectClass"];
    projectionPrimitiveId: string;
    primitiveActionIds: readonly string[];
  }[];
  reusable: true;
};

export function buildOperatorSolutionBlueprintTemplate(args: {
  session: OperatorSolutionDesignSession;
}) {
  const blueprint = buildDefaultPortalBlueprint({
    tenantId: args.session.tenantId,
    kind: args.session.blueprintKind,
    generatedAt: args.session.createdAt,
  });
  const blocks = listPortalBuilderBlocks()
    .filter((block) => block.supportedObjectClasses.includes(args.session.objectClass));

  return {
    schema: ACCELERATOR_SOLUTION_BLUEPRINT_TEMPLATE_SCHEMA,
    version: ACCELERATOR_SOLUTION_BLUEPRINT_TEMPLATE_VERSION,
    templateId: `solution_template.${args.session.archetypeId}`,
    archetypeId: args.session.archetypeId,
    label: labelForArchetype(args.session.archetypeId),
    blueprint,
    blockConfiguration: blocks.map((block) => ({
      widgetId: block.widgetId,
      blockId: block.blockId,
      objectClass: args.session.objectClass,
      projectionPrimitiveId: block.projectionPrimitiveId,
      primitiveActionIds: block.primitiveActionBindings.map((binding) => binding.actionId),
    })),
    reusable: true,
  } satisfies OperatorSolutionBlueprintTemplate;
}

export function previewOperatorSolutionTemplate(args: {
  template: OperatorSolutionBlueprintTemplate;
  sampleObjectId: string;
  generatedAt?: string | null;
}): PortalBuilderPreviewRun {
  return previewPortalBlueprint({
    blueprint: args.template.blueprint,
    sampleObjectId: args.sampleObjectId,
    generatedAt: args.generatedAt ?? null,
  });
}

export function assertOperatorSolutionTemplatePreviewable(template: OperatorSolutionBlueprintTemplate) {
  if (template.blockConfiguration.length === 0) {
    throw new Error(`Solution template ${template.templateId} has no stored block configuration.`);
  }
  if (template.blockConfiguration.some((block) => !block.projectionPrimitiveId.startsWith("accelerator.query.widget."))) {
    throw new Error(`Solution template ${template.templateId} has a block without widget projection primitive.`);
  }
  return template;
}

function labelForArchetype(archetypeId: OperatorSolutionArchetypeId) {
  return archetypeId.split("_").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" ");
}
