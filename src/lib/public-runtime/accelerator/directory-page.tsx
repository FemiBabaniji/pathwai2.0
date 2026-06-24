import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import AcceleratorPortalPageClient from "@/components/portal/accelerator/AcceleratorPortalPageClient";
import {
  preloadAcceleratorPortalPageEngagement,
} from "@/lib/accelerator/public-api";
import { resolveFounderPortalSurfaceContract } from "@/lib/accelerator/productization/founder-surface-contract";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { buildTenantPortalDirectoryPath, buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import { isAcceleratorWorkspacePageEnabled } from "@/lib/accelerator/workspace-pages";
import {
  parseAcceleratorDirectoryRequestParams,
  type AcceleratorDirectorySearchParams,
} from "@/lib/accelerator/network-directory/request-params";
import { renderFounderPortalAcceleratorDirectoryWorkspace } from "@/lib/accelerator/network-directory/render-founder-portal-directory-workspace";
import { loadAcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";
import { createClient } from "@/lib/supabase/server";
import {
  getPortalServiceRoleDb,
  readPublicPortalSearchParam,
  resolvePublicPortalPageBoundaryWithServiceRole,
} from "@/lib/public-runtime/shared/boundary";
import { resolveAcceleratorPortalAccessFromBoundary } from "@/lib/portal/accelerator-access";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<AcceleratorDirectorySearchParams>;
};

function buildFounderDirectoryProfilePath(args: {
  slug: string;
  token?: string | null;
  invite?: string | null;
  fromSlug?: string | null;
}) {
  return buildTenantPortalPath({
    runtimeFamily: "accelerator",
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    searchParams: args.fromSlug && args.fromSlug !== args.slug
      ? { from: args.fromSlug }
      : undefined,
  });
}

function buildFounderDirectoryClaimPath(args: {
  slug: string;
  token?: string | null;
  invite?: string | null;
  fromSlug?: string | null;
}) {
  return buildTenantPortalPath({
    runtimeFamily: "accelerator",
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    searchParams: {
      ...(args.fromSlug && args.fromSlug !== args.slug ? { from: args.fromSlug } : {}),
      save_portal: 1,
    },
  });
}

export default async function AcceleratorPortalDirectoryPage(props: PageProps) {
  const { slug } = await props.params;
  const resolvedSearchParams = await props.searchParams;
  const token = readPublicPortalSearchParam(resolvedSearchParams.token);
  const invite = readPublicPortalSearchParam(resolvedSearchParams.invite);
  const directoryParams = parseAcceleratorDirectoryRequestParams(resolvedSearchParams);
  const originPortalSlug = directoryParams.fromSlug ?? slug;
  const headerStore = await headers();
  const hostname = headerStore.get("x-forwarded-host") || headerStore.get("host");
  const { boundary, redirectPath } = await resolvePublicPortalPageBoundaryWithServiceRole({
    expectedRuntimeFamily: "accelerator",
    pathname: `/t/portal/${slug}/directory`,
    slug,
    token,
    invite,
    hostname,
  });

  if (redirectPath) {
    redirect(redirectPath);
  }

  const db = getPortalServiceRoleDb();
  if (!db) {
    throw new Error("Database not configured");
  }

  const access = boundary
    ? await resolveAcceleratorPortalAccessFromBoundary({
        boundary,
        token,
        inviteToken: invite,
        pathname: `/t/portal/${slug}/directory`,
        expectedRuntimeFamily: "accelerator",
      })
    : null;

  if (!access?.ok) {
    if (access?.status === 404) {
      notFound();
    }

    redirect(buildFounderDirectoryClaimPath({
      slug,
      token,
      invite,
      fromSlug: originPortalSlug,
    }));
  }

  const supabase = await createClient(hostname);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (access.accessMode !== "tenant_member") {
    if (!user) {
      redirect(buildFounderDirectoryClaimPath({
        slug,
        token,
        invite,
        fromSlug: originPortalSlug,
      }));
    }

    const tenantId = access.engagement.tenant_id;
    if (!tenantId) {
      notFound();
    }

    const portalContext = await loadAcceleratorPortalContext({
      db,
      tenantId,
      portalId: access.engagement.id,
      viewer: {
        actorClass: "founder",
      },
    });

    if (!portalContext || portalContext.claimState.claimantUserId !== user.id) {
      redirect(buildFounderDirectoryClaimPath({
        slug,
        token,
        invite,
        fromSlug: originPortalSlug,
      }));
    }
  }

  const initialEngagement = await preloadAcceleratorPortalPageEngagement({
    db,
    slug,
    token,
    invite,
    pathname: `/t/portal/${slug}/directory`,
    hostname,
    resolvedBoundary: boundary,
  });

  if (!initialEngagement?.tenantSlug) {
    notFound();
  }

  const tenant = await resolveTenantBySlug(initialEngagement.tenantSlug);
  if (!tenant) {
    notFound();
  }

  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: tenant.id,
  });
  if (
    !productConfig
    || !isAcceleratorWorkspacePageEnabled(productConfig.enabledPages, "directory")
  ) {
    redirect(buildFounderDirectoryProfilePath({
      slug,
      token,
      invite,
      fromSlug: originPortalSlug,
    }));
  }

  const runtimeFamily = resolveFounderPortalSurfaceContract(productConfig).runtimeFamily;
  const embeddedDirectoryWorkspace = await renderFounderPortalAcceleratorDirectoryWorkspace({
    tenant,
    productConfig,
    params: {
      ...directoryParams,
      fromSlug: originPortalSlug,
      accessPortalSlug: slug,
      token,
      invite,
    },
    basePath: buildTenantPortalDirectoryPath({
      runtimeFamily,
      slug,
      token,
      invite,
      from: originPortalSlug,
    }),
  });

  return (
    <AcceleratorPortalPageClient
      slug={slug}
      runtimeFamily="accelerator"
      initialEngagement={initialEngagement}
      embeddedDirectoryWorkspace={embeddedDirectoryWorkspace}
      initialPortalFocusView="directory_workspace"
    />
  );
}
