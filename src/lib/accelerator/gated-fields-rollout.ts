const FOUNDER_GATED_FIELDS_AUDIT_PILOT_TENANT_SLUGS = new Set([
  "bfn-uoft",
]);

export function isFounderGatedFieldsAuditEnabledForTenant(
  tenantSlug: string | null | undefined,
) {
  const normalizedTenantSlug = tenantSlug?.trim().toLowerCase();
  return normalizedTenantSlug
    ? FOUNDER_GATED_FIELDS_AUDIT_PILOT_TENANT_SLUGS.has(normalizedTenantSlug)
    : false;
}
