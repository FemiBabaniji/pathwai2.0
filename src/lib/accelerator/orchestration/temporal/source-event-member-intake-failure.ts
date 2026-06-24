import type { AcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";
import type { AcceleratorTemporalFailureClass } from "./workflow-failure-class";

export type MemberIntakeWorkflowFailureResult = {
  schema: "accelerator.member_intake_workflow_failure_result";
  version: 1;
  status: "not_member_intake" | "request_missing" | "stale_attempt" | "not_submitting" | "reopened";
  failureClass: AcceleratorTemporalFailureClass;
  intakeRequestId: string | null;
  intakeSubmissionId: string | null;
};

export async function reopenMemberIntakeAfterWorkflowFailure(args: {
  failureClass: AcceleratorTemporalFailureClass;
  input: AcceleratorSourceEventIngestionTemporalInput;
  stateEngineStore: AcceleratorStateEngineStore;
}): Promise<MemberIntakeWorkflowFailureResult> {
  const sourceIntake = args.input.sourceIntake ?? null;
  if (!sourceIntake) return result("not_member_intake", args.failureClass, null, null);
  const scope = {
    tenantId: args.input.tenantId,
    portalId: args.input.portalId,
    releaseId: args.input.releaseId,
  };
  const requests = await args.stateEngineStore.listPortalMemberIntakeRequests(scope);
  const request = requests.find((candidate) => candidate.intakeRequestId === sourceIntake.intakeRequestId);
  if (!request) return result("request_missing", args.failureClass, sourceIntake.intakeRequestId, sourceIntake.intakeSubmissionId);
  if (request.activeSubmissionId !== sourceIntake.intakeSubmissionId) {
    return result("stale_attempt", args.failureClass, sourceIntake.intakeRequestId, sourceIntake.intakeSubmissionId);
  }
  if (request.status !== "submitting") {
    return result("not_submitting", args.failureClass, sourceIntake.intakeRequestId, sourceIntake.intakeSubmissionId);
  }
  await args.stateEngineStore.recordPortalMemberIntakeRequest({
    ...request,
    activeSubmissionId: null,
    status: "open",
  });
  const sessions = await args.stateEngineStore.listPortalMemberSetupSessions(scope);
  const session = sessions.find((candidate) => candidate.setupSessionId === request.setupSessionId);
  if (session && session.status !== "ready") {
    await args.stateEngineStore.recordPortalMemberSetupSession({ ...session, status: "waiting_for_answers" });
  }
  return result("reopened", args.failureClass, sourceIntake.intakeRequestId, sourceIntake.intakeSubmissionId);
}

function result(
  status: MemberIntakeWorkflowFailureResult["status"],
  failureClass: AcceleratorTemporalFailureClass,
  intakeRequestId: string | null,
  intakeSubmissionId: string | null,
): MemberIntakeWorkflowFailureResult {
  return {
    schema: "accelerator.member_intake_workflow_failure_result",
    version: 1,
    status,
    failureClass,
    intakeRequestId,
    intakeSubmissionId,
  };
}
