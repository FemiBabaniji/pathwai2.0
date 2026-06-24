export type AcceleratorWorkspacePaths = {
  tenantBase: string;
  dashboard: string;
  directory: string;
  solutions?: string;
  fleet: string;
  results: string;
  campaigns: string;
  requests: string;
  questionnaires: string;
  smartIntakes: string;
  records: string;
  ask: string;
  settings: string;
  rollout: string;
};

export function buildAcceleratorWorkspacePaths(tenantSlug: string): AcceleratorWorkspacePaths {
  const normalizedTenantSlug = tenantSlug.trim().toLowerCase();
  const tenantBase = `/${normalizedTenantSlug}`;

  return {
    tenantBase,
    dashboard: `${tenantBase}/dashboard`,
    directory: `${tenantBase}/directory`,
    solutions: `${tenantBase}/dashboard/solutions`,
    fleet: `${tenantBase}/dashboard/fleet`,
    results: `${tenantBase}/dashboard/results`,
    campaigns: `${tenantBase}/dashboard/campaigns`,
    requests: `${tenantBase}/dashboard/requests`,
    questionnaires: `${tenantBase}/dashboard/questionnaires`,
    smartIntakes: `${tenantBase}/dashboard/smart-intakes`,
    records: `${tenantBase}/dashboard/records`,
    ask: `${tenantBase}/dashboard/ask`,
    settings: `${tenantBase}/dashboard/settings`,
    rollout: `${tenantBase}/dashboard/rollout`,
  };
}
