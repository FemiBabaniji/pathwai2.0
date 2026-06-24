import type {
  TenantDiscoverySafety,
  TrustPolicyApprovalRequirement,
  TrustPolicyFieldRule,
} from "./types";

export type CanonicalFieldRule = TrustPolicyFieldRule;

export function rule(
  fieldKey: string,
  config: Omit<TrustPolicyFieldRule, "fieldKey">,
): TrustPolicyFieldRule {
  return {
    fieldKey,
    ...config,
  };
}

export const ALWAYS_DISCOVERABLE: TenantDiscoverySafety = "always_discoverable_if_present";
export const FOUNDER_CONFIRMED_DISCOVERABLE: TenantDiscoverySafety = "discoverable_after_founder_confirmation";
export const OPERATOR_APPROVAL_DISCOVERABLE: TenantDiscoverySafety = "discoverable_after_operator_approval";
export const OPERATOR_ONLY_DISCOVERABLE: TenantDiscoverySafety = "operator_only_discoverable";
export const NEVER_DISCOVERABLE: TenantDiscoverySafety = "never_discoverable";

export const EDITORIAL_REVIEW: TrustPolicyApprovalRequirement = "founder_or_operator_review_required";
export const FOUNDER_REVIEW: TrustPolicyApprovalRequirement = "founder_review_required";
