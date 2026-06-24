import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";

function findFounderDetail(snapshot: OperatorWorkspaceSnapshot, portalId: string) {
  return snapshot.founderDetails.find((detail) => detail.portalId === portalId) ?? null;
}

export function buildFounderPortalHref(
  snapshot: OperatorWorkspaceSnapshot,
  portalId: string,
  suffix?: string,
) {
  const detail = findFounderDetail(snapshot, portalId);
  if (!detail?.portalSlug) return null;

  return buildTenantPortalPath({
    slug: detail.portalSlug,
    token: detail.portalShareToken,
    suffix,
    productPresetKey: snapshot.productConfig?.presetKey ?? null,
  });
}

export function buildDirectoryHref(snapshot: OperatorWorkspaceSnapshot, query: string) {
  const paths = buildAcceleratorWorkspacePaths(snapshot.tenantSlug);
  const params = new URLSearchParams({
    q: query,
  });
  return `${paths.directory}?${params.toString()}`;
}
