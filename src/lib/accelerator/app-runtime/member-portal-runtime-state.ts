import type {
  AcceleratorObjectProjectionRecord,
  AcceleratorPortalObject,
  AcceleratorSourceEvent,
} from "@/lib/accelerator/object-system";
import type {
  AcceleratorPortalMemberIntakeRequestRecord,
  AcceleratorPortalMemberIntakeSubmissionRecord,
  AcceleratorStateEngineStore,
  AcceleratorTenantPortalAppRuntime,
} from "@/lib/accelerator/state-engine";
import {
  buildMemberIntakeWidgetProjectionKey,
  buildMemberIntakeWidgetProjectionOutputRef,
} from "./member-intake-widget-projections";

export type GeneratedMemberPortalStatus =
  | "no_intake_required"
  | "waiting_for_answers"
  | "submitting"
  | "ready"
  | "missing_request";

export type GeneratedMemberPortalRuntimeState = {
  capturedCount: number;
  fields: Record<string, unknown>;
  objectEventCount: number;
  projectedWidgets: readonly GeneratedMemberPortalProjectedWidget[];
  projections: readonly AcceleratorObjectProjectionRecord[];
  requiredCount: number;
  request: AcceleratorPortalMemberIntakeRequestRecord | null;
  sourceEvents: readonly AcceleratorSourceEvent[];
  status: GeneratedMemberPortalStatus;
  submission: AcceleratorPortalMemberIntakeSubmissionRecord | null;
};

export type GeneratedMemberPortalProjectedWidget = {
  fields: Record<string, unknown>;
  outputRef: string;
  projection: AcceleratorObjectProjectionRecord;
  requirement: NonNullable<AcceleratorTenantPortalAppRuntime["memberSetup"]["sourceIntake"]>["plan"]["widgetDataRequirements"][number];
};

export async function readGeneratedMemberPortalRuntimeState(args: {
  portalApp: AcceleratorTenantPortalAppRuntime;
  stateEngineStore: AcceleratorStateEngineStore;
  userId: string;
}): Promise<GeneratedMemberPortalRuntimeState> {
  const sourceIntake = args.portalApp.memberSetup.sourceIntake;
  const empty = baseState(sourceIntake?.sourceMappingIds.length ?? 0);
  if (!sourceIntake) return { ...empty, status: "no_intake_required" };

  const scope = {
    tenantId: args.portalApp.tenantId,
    portalId: args.portalApp.hierarchy.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
  };
  const requests = await args.stateEngineStore.listPortalMemberIntakeRequests(scope);
  const request = requests.find((candidate) => (
    candidate.targetUserId === args.userId && candidate.intakePlanId === sourceIntake.intakePlanId
  )) ?? null;
  if (!request) return { ...empty, status: "missing_request" };

  const submissions = (await args.stateEngineStore.listPortalMemberIntakeSubmissions(scope))
    .filter((submission) => submission.intakeRequestId === request.intakeRequestId);
  const submission = selectActiveSubmission(request, submissions);
  const sourceEventIds = submission?.sourceEventIds ?? [];
  const sourceEvents = (await Promise.all(sourceEventIds.map((id) => args.stateEngineStore.readSourceEvent(id, scope))))
    .filter((event): event is AcceleratorSourceEvent => Boolean(event));
  const objectEvents = await args.stateEngineStore.listPortalObjectEvents(scope);
  const portalObjects = await args.stateEngineStore.listPortalObjects(scope);
  const projections = (await args.stateEngineStore.listObjectProjections(scope)).filter((projection) => (
    sourceEventIds.includes(projection.sourceEventId)
      && projection.status === "succeeded"
      && projection.channel === "object_projection.widget"
  ));
  const projectedWidgets = buildProjectedWidgets({
    portalApp: args.portalApp,
    portalObjects,
    projections,
    sourceEvents,
    submission,
  });
  const requiredCount = request.sourceMappingIds.length;
  const completeCount = sourceEventIds.filter((sourceEventId) => (
    sourceEvents.some((event) => event.sourceEventId === sourceEventId)
      && objectEvents.some((event) => event.sourceEventId === sourceEventId)
      && projectedWidgets.some((widget) => widget.projection.sourceEventId === sourceEventId)
  )).length;
  const ready = request.status === "submitted"
    && requiredCount > 0
    && completeCount >= requiredCount
    && projectedWidgets.length === (submission?.widgetProjectionKeys.length ?? 0);

  return {
    capturedCount: sourceEvents.length,
    fields: projectedWidgets.length > 0 ? mergeProjectedFields(projectedWidgets) : mergePayloadFields(sourceEvents),
    objectEventCount: objectEvents.filter((event) => sourceEventIds.includes(event.sourceEventId)).length,
    projectedWidgets,
    projections,
    request,
    requiredCount,
    sourceEvents,
    status: ready ? "ready" : request.status === "open" ? "waiting_for_answers" : "submitting",
    submission,
  };
}

function baseState(requiredCount: number): GeneratedMemberPortalRuntimeState {
  return {
    capturedCount: 0,
    fields: {},
    objectEventCount: 0,
    projectedWidgets: [],
    projections: [],
    request: null,
    requiredCount,
    sourceEvents: [],
    status: "missing_request",
    submission: null,
  };
}

function selectActiveSubmission(
  request: AcceleratorPortalMemberIntakeRequestRecord,
  submissions: readonly AcceleratorPortalMemberIntakeSubmissionRecord[],
) {
  return submissions.find((submission) => submission.intakeSubmissionId === request.activeSubmissionId)
    ?? submissions.at(-1)
    ?? null;
}

function mergePayloadFields(sourceEvents: readonly AcceleratorSourceEvent[]) {
  return sourceEvents.reduce<Record<string, unknown>>((fields, event) => ({
    ...fields,
    ...event.normalizedPayload,
  }), {});
}

function buildProjectedWidgets(args: {
  portalApp: AcceleratorTenantPortalAppRuntime;
  portalObjects: readonly AcceleratorPortalObject[];
  projections: readonly AcceleratorObjectProjectionRecord[];
  sourceEvents: readonly AcceleratorSourceEvent[];
  submission: AcceleratorPortalMemberIntakeSubmissionRecord | null;
}): GeneratedMemberPortalProjectedWidget[] {
  const sourceIntake = args.portalApp.memberSetup.sourceIntake;
  if (!sourceIntake || !args.submission) return [];
  const objectsById = new Map(args.portalObjects.map((object) => [object.objectId, object]));
  const projectionsByRef = new Map(args.projections.flatMap((projection) => (
    projection.outputRef ? [[projection.outputRef, projection] as const] : []
  )));
  return args.sourceEvents.flatMap((sourceEvent) => sourceIntake.plan.widgetDataRequirements.flatMap((requirement) => {
    const key = buildMemberIntakeWidgetProjectionKey({ requirement, sourceEventId: sourceEvent.sourceEventId });
    if (!args.submission?.widgetProjectionKeys.includes(key)) return [];
    const outputRef = buildMemberIntakeWidgetProjectionOutputRef(key);
    const projection = projectionsByRef.get(outputRef);
    const object = projection ? objectsById.get(projection.objectId) : null;
    return projection && object ? [{ fields: object.canonicalFields, outputRef, projection, requirement }] : [];
  }));
}

function mergeProjectedFields(widgets: readonly GeneratedMemberPortalProjectedWidget[]) {
  return widgets.reduce<Record<string, unknown>>((fields, widget) => ({ ...fields, ...widget.fields }), {});
}
