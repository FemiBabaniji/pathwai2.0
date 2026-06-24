import type {
  OperatorAttentionReasonKind,
  OperatorWorkspaceRecord,
} from "@/lib/accelerator/operator-workspace";

export type AcceleratorOperatorWorkspaceSection =
  | "overview"
  | "workspace_onboarding"
  | "proposals"
  | "campaigns"
  | "mentors"
  | "recommendations"
  | "activity";

export type WorkspaceStatusFilter =
  | "all"
  | OperatorWorkspaceRecord["status"];

export type WorkspaceAttentionFilter =
  | "all"
  | OperatorAttentionReasonKind;
