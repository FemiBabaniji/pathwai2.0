import type {
  AcceleratorTenantPortalMemberInstantiationSourceIntake,
  InstantiatePortalSolutionInput,
} from "./contracts";
import type { AcceleratorSourceKind } from "@/lib/accelerator/object-system";

export function buildTenantPortalMemberInstantiationSourceIntake(args: {
  functionBindings: InstantiatePortalSolutionInput["functionBindings"];
  plan: InstantiatePortalSolutionInput["sourceIntakePlan"];
  portalId: string;
  releaseId: string;
}): AcceleratorTenantPortalMemberInstantiationSourceIntake | null {
  if (!args.plan) return null;
  const businessFunctionIds = [
    ...new Set(args.functionBindings.map((binding) => binding.businessFunctionId).filter(Boolean)),
  ];
  const sourceKinds: readonly AcceleratorSourceKind[] = [
    ...new Set(args.plan.contracts.map((contract) => contract.sourceKind as AcceleratorSourceKind)),
  ];
  return {
    schema: "accelerator.tenant_portal_member_instantiation_source_intake",
    version: 1,
    actor: "registered_member",
    requiredBeforePortalObjectActivation: true,
    intakePlanId: args.plan.intakePlanId,
    questionnaireId: args.plan.questionnaireId,
    questionnaireSlug: args.plan.questionnaireSlug,
    blockStringHash: args.plan.blockStringHash,
    sourceMappingIds: args.plan.contracts.map((contract) => contract.mappingId),
    sourceKinds,
    submitRoute: `/api/app/portal/${encodeURIComponent(args.portalId)}/member-intake?releaseId=${encodeURIComponent(args.releaseId)}`,
    submitMethod: "POST",
    submissionPrimitive: "accelerator.source.capture",
    temporalWorkflow: "accelerator.workflow.source_event_ingestion",
    businessFunctionIds,
    plan: args.plan,
  };
}
