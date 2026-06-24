import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { isImmigrationWorkspaceAcceleratorPresetKey } from "@/lib/accelerator/productization/tenant-presets";
import {
  buildPublicPortalApiPath,
  buildPublicPortalPagePath,
  resolvePortalRuntimeFamilyFromPathname,
} from "@/lib/public-runtime/shared/routes";
import type { PortalRouteSearchParams } from "@/lib/portal/runtime-family";
import type {
  DirectoryScope,
  DirectorySearchMode,
} from "@/lib/accelerator/network-directory/search-state";

type TenantPortalRouteArgs = {
  slug: string;
  token?: string | null;
  invite?: string | null;
  suffix?: string;
  runtimeFamily?: Extract<PortalRuntimeFamily, "accelerator" | "immigration"> | null;
  productPresetKey?: string | null;
  searchParams?: PortalRouteSearchParams;
};

type TenantPortalDirectoryRouteArgs = Omit<TenantPortalRouteArgs, "suffix" | "searchParams"> & {
  from?: string | null;
  query?: string | null;
  scope?: DirectoryScope | null;
  searchMode?: DirectorySearchMode | null;
};

function resolvePortalRuntimeFamilyForAcceleratorPresetKey(
  presetKey: string | null | undefined,
): Extract<PortalRuntimeFamily, "accelerator" | "immigration"> {
  return isImmigrationWorkspaceAcceleratorPresetKey(presetKey) ? "immigration" : "accelerator";
}

function resolvePortalRuntimeFamily(args: TenantPortalRouteArgs): Extract<PortalRuntimeFamily, "accelerator" | "immigration"> {
  if (args.runtimeFamily) {
    return args.runtimeFamily;
  }

  if (typeof window !== "undefined") {
    const runtimeFamily = resolvePortalRuntimeFamilyFromPathname(window.location.pathname);
    if (runtimeFamily === "accelerator" || runtimeFamily === "immigration") {
      return runtimeFamily;
    }
  }

  return resolvePortalRuntimeFamilyForAcceleratorPresetKey(args.productPresetKey);
}

export function buildTenantPortalPath(args: TenantPortalRouteArgs) {
  return buildPublicPortalPagePath({
    runtimeFamily: resolvePortalRuntimeFamily(args),
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    suffix: args.suffix,
    searchParams: args.searchParams,
  });
}

export function buildTenantPortalApiPath(args: TenantPortalRouteArgs) {
  return buildPublicPortalApiPath({
    runtimeFamily: resolvePortalRuntimeFamily(args),
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    suffix: args.suffix,
    searchParams: args.searchParams,
  });
}

function buildPortalDirectorySearchParams(
  args: Pick<TenantPortalDirectoryRouteArgs, "from" | "query" | "scope" | "searchMode">,
) {
  const searchParams: PortalRouteSearchParams = {};

  if (args.from) {
    searchParams.from = args.from;
  }

  if (args.query) {
    searchParams.q = args.query;
  }

  if (args.scope && args.scope !== "all") {
    searchParams.scope = args.scope;
  }

  if (args.searchMode && args.searchMode !== "ai") {
    searchParams.mode = args.searchMode;
  }

  return searchParams;
}

export function buildTenantPortalDirectoryPath(args: TenantPortalDirectoryRouteArgs) {
  return buildPublicPortalPagePath({
    runtimeFamily: resolvePortalRuntimeFamily(args),
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    suffix: "directory",
    searchParams: buildPortalDirectorySearchParams(args),
  });
}
