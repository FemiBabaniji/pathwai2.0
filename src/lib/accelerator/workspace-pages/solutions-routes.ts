export type AcceleratorSolutionBuilderStage = "contracts" | "design" | "release";

export function buildSuperAdminSolutionsHref(tenantSlug: string) {
  return `/admin/accelerator/solutions?tenantSlug=${encodeURIComponent(tenantSlug)}`;
}

export function buildSuperAdminSolutionDesignHref(tenantSlug: string, solutionSlug: string) {
  return buildSuperAdminSolutionStageHref(tenantSlug, solutionSlug, "design");
}

export function buildSuperAdminSolutionPortalPreviewHref(args: {
  previewObjectId: string;
  solutionSlug: string;
  tenantSlug: string;
}) {
  const params = new URLSearchParams({
    preview: "portal-builder",
    previewObjectId: args.previewObjectId,
    tenantSlug: args.tenantSlug,
  });
  return `/admin/accelerator/solutions/${encodeURIComponent(args.solutionSlug)}?${params.toString()}`;
}

export function buildSuperAdminSolutionStageHref(
  tenantSlug: string,
  solutionSlug: string,
  stage: AcceleratorSolutionBuilderStage,
) {
  const params = new URLSearchParams({ tenantSlug });
  if (stage !== "design") params.set("stage", stage);
  return `/admin/accelerator/solutions/${encodeURIComponent(solutionSlug)}?${params.toString()}`;
}
