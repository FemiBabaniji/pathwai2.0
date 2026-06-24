import type { TenantPortfolioIndexFieldKey } from "@/lib/accelerator/tenant-controller/schema";
import {
  CANONICAL_FIELD_RULES,
  DEFAULT_CANONICAL_FIELD_RULE,
  ORDERED_CANONICAL_FIELD_RULES,
} from "./field-policy-canonical";
import type { PortfolioVisibilityClass } from "./types";
import {
  TENANT_INDEX_FIELD_POLICY_RULES,
} from "./field-policy-tenant-index";

export { TENANT_INDEX_FIELD_POLICY_RULES } from "./field-policy-tenant-index";

export type PortfolioCanonicalFieldAccessGate = Extract<
  PortfolioVisibilityClass,
  "founder_private" | "operator_only"
>;

export function resolveTenantIndexFieldPolicyRule(
  fieldKey: TenantPortfolioIndexFieldKey,
) {
  return TENANT_INDEX_FIELD_POLICY_RULES[fieldKey];
}

export function resolvePortfolioCanonicalFieldPolicyRule(
  canonicalPath: string | null | undefined,
) {
  const normalizedPath = canonicalPath?.trim();
  if (!normalizedPath) {
    return DEFAULT_CANONICAL_FIELD_RULE;
  }

  const match = ORDERED_CANONICAL_FIELD_RULES.find(([path]) => (
    normalizedPath === path || normalizedPath.startsWith(`${path}.`)
  ));

  return match?.[1] ?? DEFAULT_CANONICAL_FIELD_RULE;
}

export function resolvePortfolioCanonicalFieldAccessGate(
  canonicalPath: string | null | undefined,
): PortfolioCanonicalFieldAccessGate | null {
  const visibility = resolvePortfolioCanonicalFieldPolicyRule(canonicalPath).visibility;
  return visibility === "founder_private" || visibility === "operator_only"
    ? visibility
    : null;
}

export function listTrustPolicyFieldInventory() {
  return {
    tenantIndexFields: { ...TENANT_INDEX_FIELD_POLICY_RULES },
    canonicalFields: { ...CANONICAL_FIELD_RULES },
  };
}
