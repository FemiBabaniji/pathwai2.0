import type {
  MemberInstantiationQuestionBlockContract,
  MemberInstantiationQuestionParentContract,
  MemberInstantiationQuestionSurface,
  MemberInstantiationQuestionSurfaceContract,
} from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";
import {
  MEMBER_INSTANTIATION_QUESTION_BLOCK_CONTRACT_VERSION,
  buildMemberInstantiationQuestionBlockContract,
  buildMemberInstantiationQuestionGroupContracts,
  buildMemberInstantiationQuestionParentContract,
  describeMemberInstantiationQuestionSurfaces,
  flattenMemberInstantiationQuestionGroups,
  memberInstantiationQuestionSurfaces,
  normalizeMemberInstantiationQuestionSurfaces,
  validateMemberInstantiationQuestionCascade,
} from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";
import type { AcceleratorWorkspaceQuestionTypeId } from "./AcceleratorWorkspaceQuestionTypes";

export const ACCELERATOR_WORKSPACE_QUESTION_BLOCK_CONTRACT_VERSION =
  MEMBER_INSTANTIATION_QUESTION_BLOCK_CONTRACT_VERSION;

export const acceleratorWorkspaceQuestionSurfaces = memberInstantiationQuestionSurfaces;

export {
  buildMemberInstantiationQuestionBlockContract as buildAcceleratorWorkspaceQuestionBlockContract,
  buildMemberInstantiationQuestionGroupContracts as buildAcceleratorWorkspaceQuestionGroupContracts,
  buildMemberInstantiationQuestionParentContract as buildAcceleratorWorkspaceQuestionParentContract,
  describeMemberInstantiationQuestionSurfaces as describeAcceleratorWorkspaceQuestionSurfaces,
  flattenMemberInstantiationQuestionGroups as flattenAcceleratorWorkspaceQuestionGroupContracts,
  normalizeMemberInstantiationQuestionSurfaces as normalizeAcceleratorWorkspaceQuestionSurfaces,
  validateMemberInstantiationQuestionCascade as validateAcceleratorWorkspaceQuestionCascade,
};

export type AcceleratorWorkspaceQuestionSurface = MemberInstantiationQuestionSurface;
export type AcceleratorWorkspaceQuestionBlockContract = MemberInstantiationQuestionBlockContract;
export type AcceleratorWorkspaceQuestionBlockParentContract = MemberInstantiationQuestionParentContract;
export type AcceleratorWorkspaceQuestionSurfaceContract = MemberInstantiationQuestionSurfaceContract;

export type AcceleratorWorkspaceQuestionBlockModel = {
  contract: AcceleratorWorkspaceQuestionBlockContract;
  fieldPath: string;
  index: number;
  key: string;
  label: string;
  required: boolean;
  typeId: AcceleratorWorkspaceQuestionTypeId;
};
