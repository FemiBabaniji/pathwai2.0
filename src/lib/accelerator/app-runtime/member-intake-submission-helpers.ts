import type {
  AcceleratorPortalMemberIntakeRequestRecord,
  AcceleratorTenantPortalMemberInstantiationSourceIntake,
} from "@/lib/accelerator/state-engine";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { AcceleratorMemberIntakeSourceEventMetadata } from "@/lib/accelerator/orchestration/temporal/source-event-workflow-contracts";
import type { AcceleratorSolutionSourceIntakeSubmissionPrimitiveInput } from "@/lib/accelerator/solutions/source-intake-contracts";
import {
  buildMemberIntakeWidgetProjectionKey,
  listMemberIntakeWidgetRequirementsForMapping,
  toMemberIntakeWidgetProjectionRequirement,
} from "./member-intake-widget-projections";

type SourceIntakeContract = AcceleratorTenantPortalMemberInstantiationSourceIntake["plan"]["contracts"][number];

export function buildMemberIntakeSubmissionId(args: {
  durableSubmissionId: string;
  mappingId: string;
}) {
  return `member_intake_submission_${hashAcceleratorPrimitiveValue(args).slice(0, 28)}`;
}

export function buildDurableMemberIntakeSubmissionId(args: {
  answerHash: string;
  blockStringHash: string;
  intakeRequestId: string;
}) {
  return `member_intake_submission_record_${hashAcceleratorPrimitiveValue(args).slice(0, 28)}`;
}

export function verifyRequestedMemberIntakeContracts(args: {
  contracts: readonly SourceIntakeContract[];
  intakeRequest: AcceleratorPortalMemberIntakeRequestRecord;
  sourceIntake: AcceleratorTenantPortalMemberInstantiationSourceIntake;
}): { ok: true } | { ok: false; error: string } {
  const contractIds = new Set(args.intakeRequest.contractIds);
  const requestBlockIds = new Set(args.intakeRequest.requestBlockIds);
  const sourceMappingIds = new Set(args.intakeRequest.sourceMappingIds);
  for (const contract of args.contracts) {
    if (!contractIds.has(contract.contractId)) {
      return { ok: false, error: `Submitted contract ${contract.contractId} is not part of the Temporal-created intake request.` };
    }
    if (!requestBlockIds.has(contract.requestBlockId)) {
      return { ok: false, error: `Submitted request block ${contract.requestBlockId} is not part of the Temporal-created intake request.` };
    }
    if (!sourceMappingIds.has(contract.mappingId)) {
      return { ok: false, error: `Submitted source mapping ${contract.mappingId} is not part of the Temporal-created intake request.` };
    }
  }
  const runtimeContractIds = new Set(args.sourceIntake.plan.contracts.map((contract) => contract.contractId));
  const missing = args.intakeRequest.contractIds.find((contractId) => !runtimeContractIds.has(contractId));
  return missing
    ? { ok: false, error: `The stored intake request references contract ${missing} that is missing from the packaged runtime.` }
    : { ok: true };
}

export function buildMemberIntakeSourceEventPayload(args: {
  primitiveInput: AcceleratorSolutionSourceIntakeSubmissionPrimitiveInput;
}) {
  return { ...args.primitiveInput.normalizedPayload.fields };
}

export function buildMemberIntakeSourceEventMetadata(args: {
  contract: SourceIntakeContract;
  durableSubmissionId: string;
  email: string | null;
  intakeRequestId: string;
  memberUserId: string;
  primitiveInput: AcceleratorSolutionSourceIntakeSubmissionPrimitiveInput;
  sourceIntake: AcceleratorTenantPortalMemberInstantiationSourceIntake;
  submittedAt: string;
}): AcceleratorMemberIntakeSourceEventMetadata {
  return {
    actor: "registered_member",
    blockStringHash: args.sourceIntake.blockStringHash,
    contractId: args.contract.contractId,
    intakeRequestId: args.intakeRequestId,
    intakeSubmissionId: args.durableSubmissionId,
    memberEmail: args.email,
    memberUserId: args.memberUserId,
    questionnaireId: args.sourceIntake.questionnaireId,
    requestBlockId: args.primitiveInput.normalizedPayload.requestBlockId,
    sourceIntakePlanId: args.sourceIntake.intakePlanId,
    sourceMappingId: args.primitiveInput.sourceMappingId,
    submittedAt: args.submittedAt,
    submissionId: args.primitiveInput.externalId,
    widgetRequirements: listMemberIntakeWidgetRequirementsForMapping({
      sourceIntake: args.sourceIntake,
      sourceMappingId: args.primitiveInput.sourceMappingId,
    }).map(toMemberIntakeWidgetProjectionRequirement),
  };
}

export function buildMemberIntakeSubmissionWidgetProjectionKeys(args: {
  preparedSubmissions: readonly {
    expectedSourceEvent: { sourceEventId: string };
    temporalInput: { sourceIntake?: AcceleratorMemberIntakeSourceEventMetadata | null };
  }[];
}) {
  return args.preparedSubmissions.flatMap((submission) => (
    (submission.temporalInput.sourceIntake?.widgetRequirements ?? []).map((requirement) => (
      buildMemberIntakeWidgetProjectionKey({
        requirement,
        sourceEventId: submission.expectedSourceEvent.sourceEventId,
      })
    ))
  ));
}
