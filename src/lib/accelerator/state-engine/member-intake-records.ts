import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type { TenantPortalAppMemberAccessPlan } from "@/lib/accelerator/app-runtime/member-access";
import type { AcceleratorTenantPortalAppRuntime } from "./contracts";

export type AcceleratorPortalMemberSetupSessionRecord = {
  schema: "accelerator.portal_member_setup_session_record";
  version: 1;
  setupSessionId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  appId: string;
  targetUserId: string;
  intakePlanId: string | null;
  questionnaireId: string | null;
  status: "waiting_for_login" | "waiting_for_answers" | "ready";
  createdAt: string;
};

export type AcceleratorPortalMemberIntakeRequestRecord = {
  schema: "accelerator.portal_member_intake_request_record";
  version: 1;
  intakeRequestId: string;
  setupSessionId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  appId: string;
  targetUserId: string;
  intakePlanId: string;
  questionnaireId: string;
  questionnaireSlug: string;
  blockStringHash: string;
  requestBlockIds: readonly string[];
  contractIds: readonly string[];
  sourceMappingIds: readonly string[];
  activeSubmissionId: string | null;
  status: "open" | "submitting" | "submitted" | "expired";
  createdAt: string;
};

export type AcceleratorPortalMemberIntakeSubmissionRecord = {
  schema: "accelerator.portal_member_intake_submission_record";
  version: 1;
  intakeSubmissionId: string;
  intakeRequestId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  appId: string;
  targetUserId: string;
  sourceEventIds: readonly string[];
  widgetProjectionKeys: readonly string[];
  workflowIds: readonly string[];
  submittedAt: string;
};

export function buildTenantPortalMemberSetupRecords(args: {
  accessPlan: TenantPortalAppMemberAccessPlan;
  createdAt: string;
  portalApp: AcceleratorTenantPortalAppRuntime;
}) {
  const intake = args.portalApp.memberSetup.sourceIntake;
  const targets = args.accessPlan.membershipJobs.map((job) => job.targetUserId);
  const records = targets.map((targetUserId) => buildTenantPortalMemberSetupRecordsForTarget({
    createdAt: args.createdAt,
    portalApp: args.portalApp,
    targetUserId,
  }));
  const sessions = records.flatMap((record) => record.sessions);
  const intakeRequests = records.flatMap((record) => record.intakeRequests);
  return { intakeRequests, sessions };
}

export function buildTenantPortalMemberSetupRecordsForTarget(args: {
  createdAt: string;
  portalApp: AcceleratorTenantPortalAppRuntime;
  targetUserId: string;
}) {
  const intake = args.portalApp.memberSetup.sourceIntake;
  const setupSessionId = setupSessionIdFor(args.portalApp, args.targetUserId);
  const session = {
    schema: "accelerator.portal_member_setup_session_record",
    version: 1,
    setupSessionId,
    tenantId: args.portalApp.tenantId,
    portalId: args.portalApp.hierarchy.portalId,
    releaseId: args.portalApp.blueprintReleaseId,
    appId: args.portalApp.appId,
    targetUserId: args.targetUserId,
    intakePlanId: intake?.intakePlanId ?? null,
    questionnaireId: intake?.questionnaireId ?? null,
    status: intake ? "waiting_for_answers" : "ready",
    createdAt: args.createdAt,
  } satisfies AcceleratorPortalMemberSetupSessionRecord;
  const intakeRequest = intake ? ({
    schema: "accelerator.portal_member_intake_request_record",
    version: 1,
    intakeRequestId: `member_intake_request_${hashAcceleratorPrimitiveValue({
      intakePlanId: intake.intakePlanId,
      setupSessionId,
    }).slice(0, 24)}`,
    setupSessionId,
    tenantId: session.tenantId,
    portalId: session.portalId,
    releaseId: session.releaseId,
    appId: session.appId,
    targetUserId: session.targetUserId,
    intakePlanId: intake.intakePlanId,
    questionnaireId: intake.questionnaireId,
    questionnaireSlug: intake.questionnaireSlug,
    blockStringHash: intake.blockStringHash,
    requestBlockIds: intake.plan.requestBlocks.map((block) => block.id),
    contractIds: intake.plan.contracts.map((contract) => contract.contractId),
    sourceMappingIds: intake.sourceMappingIds,
    activeSubmissionId: null,
    status: "open",
    createdAt: args.createdAt,
  } satisfies AcceleratorPortalMemberIntakeRequestRecord) : null;
  return {
    intakeRequests: intakeRequest ? [intakeRequest] : [],
    sessions: [session],
  };
}

function setupSessionIdFor(portalApp: AcceleratorTenantPortalAppRuntime, targetUserId: string) {
  return `member_setup_session_${hashAcceleratorPrimitiveValue({
    appId: portalApp.appId,
    releaseId: portalApp.blueprintReleaseId,
    targetUserId,
  }).slice(0, 24)}`;
}
