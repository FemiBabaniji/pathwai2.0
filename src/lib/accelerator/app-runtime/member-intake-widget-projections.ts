import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { AcceleratorSolutionSourceIntakeWidgetRequirement } from "@/lib/accelerator/solutions/source-intake/types";
import type { AcceleratorTenantPortalMemberInstantiationSourceIntake } from "@/lib/accelerator/state-engine";

export type MemberIntakeWidgetProjectionRequirement = Pick<
  AcceleratorSolutionSourceIntakeWidgetRequirement,
  "blockId" | "instanceId" | "mappingId" | "projectionPrimitiveId" | "sourceKind" | "widgetId"
>;

export function toMemberIntakeWidgetProjectionRequirement(
  requirement: AcceleratorSolutionSourceIntakeWidgetRequirement,
): MemberIntakeWidgetProjectionRequirement {
  return {
    blockId: requirement.blockId,
    instanceId: requirement.instanceId,
    mappingId: requirement.mappingId,
    projectionPrimitiveId: requirement.projectionPrimitiveId,
    sourceKind: requirement.sourceKind,
    widgetId: requirement.widgetId,
  };
}

export function listMemberIntakeWidgetRequirementsForMapping(args: {
  sourceIntake: AcceleratorTenantPortalMemberInstantiationSourceIntake;
  sourceMappingId: string;
}) {
  return args.sourceIntake.plan.widgetDataRequirements
    .filter((requirement) => requirement.mappingId === args.sourceMappingId);
}

export function buildMemberIntakeWidgetProjectionKey(args: {
  requirement: MemberIntakeWidgetProjectionRequirement;
  sourceEventId: string;
}) {
  return `member_intake_widget_${hashAcceleratorPrimitiveValue({
    blockId: args.requirement.blockId,
    instanceId: args.requirement.instanceId,
    mappingId: args.requirement.mappingId,
    projectionPrimitiveId: args.requirement.projectionPrimitiveId,
    sourceEventId: args.sourceEventId,
    widgetId: args.requirement.widgetId,
  }).slice(0, 32)}`;
}

export function buildMemberIntakeWidgetProjectionOutputRef(key: string) {
  return `member_intake_widget_requirement://${key}`;
}
