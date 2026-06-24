import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { buildTenantPortalDirectoryPath, buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import { buildAcceleratorDirectoryHref } from "@/lib/accelerator/productization/directory-href";

type FounderRuntimeFamily = Extract<PortalRuntimeFamily, "accelerator" | "immigration">;

function normalizeSlug(value?: string | null) {
  const slug = value?.trim().toLowerCase() ?? "";
  return slug || null;
}

function buildPortalProfileHref(args: {
  runtimeFamily: FounderRuntimeFamily;
  slug: string;
  token?: string | null;
  invite?: string | null;
  originPortalSlug?: string | null;
}) {
  const originPortalSlug = normalizeSlug(args.originPortalSlug);

  return buildTenantPortalPath({
    runtimeFamily: args.runtimeFamily,
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    searchParams: originPortalSlug && originPortalSlug !== args.slug
      ? { from: originPortalSlug }
      : undefined,
  });
}

function buildPortalDirectoryHref(args: {
  runtimeFamily: FounderRuntimeFamily;
  slug: string;
  token?: string | null;
  invite?: string | null;
  originPortalSlug?: string | null;
}) {
  const originPortalSlug = normalizeSlug(args.originPortalSlug);
  const directoryPortalSlug = originPortalSlug && originPortalSlug !== args.slug
    ? originPortalSlug
    : args.slug;
  const preserveAccessParams = directoryPortalSlug === args.slug;

  return buildTenantPortalDirectoryPath({
    runtimeFamily: args.runtimeFamily,
    slug: directoryPortalSlug,
    token: preserveAccessParams ? args.token : null,
    invite: preserveAccessParams ? args.invite : null,
  });
}

export function buildFounderPortalWorkspaceLinks(args: {
  runtimeFamily: FounderRuntimeFamily;
  slug: string;
  token?: string | null;
  invite?: string | null;
  originPortalSlug?: string | null;
}) {
  return {
    profileHref: buildPortalProfileHref(args),
    directoryHref: buildPortalDirectoryHref(args),
  } as const;
}

export function buildFounderDirectoryHref(args: {
  runtimeFamily: FounderRuntimeFamily;
  portalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  originPortalSlug?: string | null;
  directoryBasePath: string;
}) {
  const portalSlug = normalizeSlug(args.portalSlug);

  if (portalSlug) {
    return buildFounderPortalWorkspaceLinks({
      runtimeFamily: args.runtimeFamily,
      slug: portalSlug,
      token: args.token,
      invite: args.invite,
      originPortalSlug: args.originPortalSlug,
    }).directoryHref;
  }

  return buildAcceleratorDirectoryHref({
    directoryBasePath: args.directoryBasePath,
    fromSlug: normalizeSlug(args.originPortalSlug),
    accessPortalSlug: portalSlug,
    token: args.token,
    invite: args.invite,
  });
}
