export type MipadFlowScope = {
  tenantId?: string | null;
  tenantName?: string | null;
  tenantSlug?: string | null;
  portalId?: string | null;
  portalSlug?: string | null;
};

export type ResolvedMipadFlowScope = {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  portalId: string;
  portalSlug: string;
};

export function buildMipadWorkspacePath(tenantSlug: string, portalSlug: string) {
  return `/${tenantSlug}/dashboard/solutions/${portalSlug}`;
}
