import type {
  AcceleratorWorkspaceQuestionCopy,
  AcceleratorWorkspaceQuestionTypeId,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { MemberInstantiationQuestionBlockContract } from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";
import type { PortalBuilderInstantiationQuestionField } from "@/lib/accelerator/portal-builder/question-contracts";

type QuestionTypeSource = Pick<PortalBuilderInstantiationQuestionField, "questionType">;
type QuestionCopySource = Pick<PortalBuilderInstantiationQuestionField, "copy">;

export function contractQuestionTypeForField(
  field: QuestionTypeSource,
): {
  explicit: boolean;
  typeId: AcceleratorWorkspaceQuestionTypeId;
} {
  return {
    explicit: true,
    typeId: field.questionType,
  };
}

export function contractQuestionCopyForField(
  field: QuestionCopySource,
): AcceleratorWorkspaceQuestionCopy {
  return field.copy;
}

export function contractFieldIdentity({
  contract,
}: {
  contract: MemberInstantiationQuestionBlockContract;
}) {
  return contract.child.identity;
}
