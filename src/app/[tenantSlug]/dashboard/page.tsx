import { notFound, redirect } from "next/navigation";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import {
  buildAcceleratorWorkspacePageHrefMap,
  type AcceleratorWorkspacePageKey,
  resolveFirstEnabledAcceleratorWorkspacePageHref,
} from "@/lib/accelerator/workspace-pages";
import {
  loadOptionalAcceleratorWorkspaceContext,
  requirePageAcceleratorWorkspaceContext,
  type AcceleratorWorkspacePageProps,
} from "@/lib/accelerator/workspace-context";

type TenantDashboardSearchParams = Record<string, string | string[] | undefined>;

function buildTenantDashboardRedirectHref(
  hrefByPageKey: ReturnType<typeof buildAcceleratorWorkspacePageHrefMap>,
  enabledPages: readonly AcceleratorWorkspacePageKey[] | null | undefined,
  searchParams: TenantDashboardSearchParams,
) {
  const search = new URLSearchParams();

  for (const [key, rawValue] of Object.entries(searchParams)) {
    if (Array.isArray(rawValue)) {
      for (const value of rawValue) {
        if (value) {
          search.append(key, value);
        }
      }
      continue;
    }

    if (rawValue) {
      search.set(key, rawValue);
    }
  }

  const redirectHref = resolveFirstEnabledAcceleratorWorkspacePageHref({
    enabledPages,
    hrefByPageKey,
  });
  if (!redirectHref) {
    return null;
  }

  return search.size > 0 ? `${redirectHref}?${search.toString()}` : redirectHref;
}

export default function TenantDashboardPage({
  acceleratorWorkspace,
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<TenantDashboardSearchParams>;
} & AcceleratorWorkspacePageProps) {
  return (
    <TenantDashboardSuspenseBoundary>
      <TenantDashboardPageContent
        acceleratorWorkspace={acceleratorWorkspace}
        params={params}
        searchParams={searchParams}
      />
    </TenantDashboardSuspenseBoundary>
  );
}

export async function TenantDashboardPageContent({
  acceleratorWorkspace,
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<TenantDashboardSearchParams>;
} & AcceleratorWorkspacePageProps): Promise<never> {
  const [{ tenantSlug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const seededWorkspace = acceleratorWorkspace ?? loadOptionalAcceleratorWorkspaceContext(tenantSlug);
  const workspace = await requirePageAcceleratorWorkspaceContext({
    access: "read",
    acceleratorWorkspace: seededWorkspace,
    tenantSlug,
    nextPath: `/${tenantSlug}/dashboard`,
  });

  const redirectHref = buildTenantDashboardRedirectHref(
    buildAcceleratorWorkspacePageHrefMap(workspace.workspacePaths),
    workspace.productConfig?.enabledPages ?? null,
    resolvedSearchParams,
  );

  if (!redirectHref) {
    notFound();
  }

  redirect(redirectHref);
}
