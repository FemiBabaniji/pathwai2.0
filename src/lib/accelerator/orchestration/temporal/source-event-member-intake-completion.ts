import type { AcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";
import type {
  AcceleratorRuntimeSnapshotActivityResult,
  AcceleratorSourceEventTemporalRuntimeContext,
} from "./source-event-activities";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";
import { buildMemberIntakeWidgetProjectionOutputRef } from "@/lib/accelerator/app-runtime/member-intake-widget-projections";

export async function completeMemberIntakeRequestIfReady(args: {
  context: AcceleratorSourceEventTemporalRuntimeContext;
  input: AcceleratorSourceEventIngestionTemporalInput;
  snapshot: AcceleratorRuntimeSnapshotActivityResult;
  stateEngineStore: AcceleratorStateEngineStore;
}) {
  const sourceIntake = args.input.sourceIntake ?? null;
  const intakeRequestId = sourceIntake?.intakeRequestId ?? null;
  const intakeSubmissionId = sourceIntake?.intakeSubmissionId ?? null;
  if (!intakeRequestId || !intakeSubmissionId) return;

  const scope = args.context.stateEngineContext;
  const submissions = await args.stateEngineStore.listPortalMemberIntakeSubmissions(scope);
  const submission = submissions.find((record) => record.intakeSubmissionId === intakeSubmissionId);
  if (!submission) return;
  const persistedEvents = await Promise.all(submission.sourceEventIds.map((sourceEventId) => (
    args.stateEngineStore.readSourceEvent(sourceEventId, scope)
  )));
  if (persistedEvents.some((event) => !event)) return;
  if (args.snapshot.objectCount < 1 || args.snapshot.projectionCount < 1) return;

  const requests = await args.stateEngineStore.listPortalMemberIntakeRequests(scope);
  const request = requests.find((record) => record.intakeRequestId === intakeRequestId);
  if (!request) return;
  if (request.activeSubmissionId !== intakeSubmissionId) return;
  const objectEvents = await args.stateEngineStore.listPortalObjectEvents(scope);
  const projections = await args.stateEngineStore.listObjectProjections(scope);
  const objectComplete = submission.sourceEventIds.every((sourceEventId) => (
    objectEvents.some((event) => event.sourceEventId === sourceEventId)
  ));
  if (!objectComplete) return;
  const succeededWidgetRefs = new Set(projections
    .filter((projection) => projection.channel === "object_projection.widget" && projection.status === "succeeded")
    .map((projection) => projection.outputRef)
    .filter((ref): ref is string => Boolean(ref)));
  const widgetComplete = submission.widgetProjectionKeys.length > 0
    && submission.widgetProjectionKeys.every((key) => succeededWidgetRefs.has(buildMemberIntakeWidgetProjectionOutputRef(key)));
  if (!widgetComplete) return;
  await args.stateEngineStore.recordPortalMemberIntakeRequest({ ...request, status: "submitted" });
  const sessions = await args.stateEngineStore.listPortalMemberSetupSessions(scope);
  const setupSession = sessions.find((record) => record.setupSessionId === request.setupSessionId);
  if (setupSession) await args.stateEngineStore.recordPortalMemberSetupSession({ ...setupSession, status: "ready" });
}
