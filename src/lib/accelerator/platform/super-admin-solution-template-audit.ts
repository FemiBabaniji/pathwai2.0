import { ACCELERATOR_SOURCE_KINDS } from "@/lib/accelerator/object-system/source-events";
import { listPortalBuilderBlocks } from "@/lib/accelerator/portal-builder/blocks";
import { SUPER_ADMIN_SOLUTION_TEMPLATES } from "./super-admin-solution-template-catalog";

export function assertSuperAdminSolutionTemplateContracts() {
  const sourceKinds = new Set<string>(ACCELERATOR_SOURCE_KINDS);
  const blocksByWidgetId = new Map(listPortalBuilderBlocks().map((block) => [block.widgetId, block]));

  for (const template of SUPER_ADMIN_SOLUTION_TEMPLATES) {
    const invalidSources = template.sourceKinds.filter((sourceKind) => !sourceKinds.has(sourceKind));
    if (invalidSources.length > 0) {
      throw new Error(`${template.id} has unsupported source kinds: ${invalidSources.join(", ")}`);
    }

    const invalidWidgets = template.widgetIds.filter((widgetId) => {
      const block = blocksByWidgetId.get(widgetId as never);
      return !block || !block.supportedObjectClasses.includes(template.objectClass);
    });
    if (invalidWidgets.length > 0) {
      throw new Error(`${template.id} has widgets unsupported by ${template.objectClass}: ${invalidWidgets.join(", ")}`);
    }
  }

  return true;
}
