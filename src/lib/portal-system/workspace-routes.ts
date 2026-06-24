export type PortalWorkspacePaths = {
  tenantBase: string;
  dashboard: string;
  directory: string;
  fleet: string;
  results: string;
  campaigns: string;
  requests: string;
  questionnaires: string;
  smartIntakes: string;
  ask: string;
  settings: string;
  rollout: string;
};

export function buildPortalWorkspacePaths(tenantSlug: string): PortalWorkspacePaths {
  const normalizedTenantSlug = tenantSlug.trim().toLowerCase();
  const tenantBase = `/${normalizedTenantSlug}`;

  return {
    tenantBase,
    dashboard: `${tenantBase}/dashboard`,
    directory: `${tenantBase}/directory`,
    fleet: `${tenantBase}/dashboard/fleet`,
    results: `${tenantBase}/dashboard/results`,
    campaigns: `${tenantBase}/dashboard/campaigns`,
    requests: `${tenantBase}/dashboard/requests`,
    questionnaires: `${tenantBase}/dashboard/questionnaires`,
    smartIntakes: `${tenantBase}/dashboard/smart-intakes`,
    ask: `${tenantBase}/dashboard/ask`,
    settings: `${tenantBase}/dashboard/settings`,
    rollout: `${tenantBase}/dashboard/rollout`,
  };
}
