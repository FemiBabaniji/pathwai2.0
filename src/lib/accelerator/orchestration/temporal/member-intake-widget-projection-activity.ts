import {
  buildMemberIntakeWidgetProjectionKey,
  buildMemberIntakeWidgetProjectionOutputRef,
} from "@/lib/accelerator/app-runtime/member-intake-widget-projections";
import {
  buildAcceleratorObjectProjectionRecord,
  type AcceleratorObjectProjectionRecord,
} from "@/lib/accelerator/object-system";
import type { AcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";
import type { AcceleratorSourceEventTemporalRuntimeContext } from "./source-event-activities";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";

export async function materializeMemberIntakeWidgetRequirementProjections(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  input: AcceleratorSourceEventIngestionTemporalInput | null;
  materializedAt: string;
  objectId: string | null;
  projections: readonly AcceleratorObjectProjectionRecord[];
  sourceEventId: string | null;
  stateEngineStore: AcceleratorStateEngineStore;
}) {
  const requirements = args.input?.sourceIntake?.widgetRequirements ?? [];
  if (requirements.length === 0 || !args.sourceEventId || !args.objectId) return [];
  const lineageProjection = args.projections.find((projection) => (
    projection.channel === "object_projection.widget"
      && projection.status === "succeeded"
      && projection.sourceEventId === args.sourceEventId
      && projection.objectId === args.objectId
  )) ?? await readExistingLineageProjection(args);
  if (!lineageProjection) return [];

  const materialized = requirements.map((requirement) => {
    const key = buildMemberIntakeWidgetProjectionKey({
      requirement,
      sourceEventId: args.sourceEventId!,
    });
    return buildAcceleratorObjectProjectionRecord({
      channel: "object_projection.widget",
      tenantId: lineageProjection.tenantId,
      portalId: lineageProjection.portalId,
      sourceEventId: lineageProjection.sourceEventId,
      objectId: lineageProjection.objectId,
      primitiveRunId: lineageProjection.primitiveRunId,
      releaseId: lineageProjection.releaseId,
      status: "succeeded",
      freshnessAt: args.materializedAt,
      outputRef: buildMemberIntakeWidgetProjectionOutputRef(key),
    });
  });
  for (const projection of materialized) await args.stateEngineStore.recordObjectProjection(projection);
  return materialized;
}

async function readExistingLineageProjection(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  objectId: string | null;
  sourceEventId: string | null;
  stateEngineStore: AcceleratorStateEngineStore;
}) {
  const projections = await args.stateEngineStore.listObjectProjections(args.context.stateEngineContext);
  return projections.find((projection) => (
    projection.channel === "object_projection.widget"
      && projection.status === "succeeded"
      && projection.sourceEventId === args.sourceEventId
      && projection.objectId === args.objectId
      && !projection.outputRef?.startsWith("member_intake_widget_requirement://")
  )) ?? null;
}
