import type {
  PortalRouteSearchParams,
  PortalRuntimeFamily,
} from "@/lib/portal/runtime-family";
import { buildTenantHostUrl, getCanonicalAppOrigin } from "@/lib/tenant/url";

type PublicPortalRouteArgs = {
  runtimeFamily: PortalRuntimeFamily;
  slug: string;
  token?: string | null;
  invite?: string | null;
  suffix?: string;
  searchParams?: PortalRouteSearchParams;
};

type PublicPortalPageUrlArgs = PublicPortalRouteArgs & {
  appOrigin?: string | null;
  tenantHostname?: string | null;
  currentHost?: string | null;
  publicRouteStyle?: "default_host" | "tenant_slug" | "shared_portal" | null;
};

function normalizeSuffix(value?: string) {
  if (!value) return "";
  return value.startsWith("/") ? value : `/${value}`;
}

function buildPortalSearch(params: {
  token?: string | null;
  invite?: string | null;
  searchParams?: PortalRouteSearchParams;
}) {
  const search = new URLSearchParams();
  if (params.token) search.set("token", params.token);
  if (params.invite) search.set("invite", params.invite);
  for (const [key, value] of Object.entries(params.searchParams ?? {})) {
    if (value === null || value === undefined) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

function buildTenantHostedPortalPagePath(args: Omit<PublicPortalRouteArgs, "runtimeFamily">) {
  return `/${encodeURIComponent(args.slug)}${normalizeSuffix(args.suffix)}${buildPortalSearch(args)}`;
}

function resolveCanonicalPageBase(runtimeFamily: PortalRuntimeFamily) {
  switch (runtimeFamily) {
    case "accelerator":
      return "/t/portal" as const;
    case "immigration":
      return "/i/portal" as const;
    case "hospitality":
    default:
      return "/portal" as const;
  }
}

function resolveCanonicalApiBase(runtimeFamily: PortalRuntimeFamily) {
  switch (runtimeFamily) {
    case "accelerator":
      return "/api/t/portal" as const;
    case "immigration":
      return "/api/i/portal" as const;
    case "hospitality":
    default:
      return "/api/portal" as const;
  }
}

export function resolvePortalRuntimeFamilyFromPathname(
  pathname: string | null | undefined,
): PortalRuntimeFamily | null {
  if (!pathname) return null;

  if (
    pathname === "/i/portal"
    || pathname.startsWith("/i/portal/")
    || pathname === "/api/i/portal"
    || pathname.startsWith("/api/i/portal/")
  ) {
    return "immigration";
  }

  if (
    pathname === "/t/portal"
    || pathname.startsWith("/t/portal/")
    || pathname === "/api/t/portal"
    || pathname.startsWith("/api/t/portal/")
  ) {
    return "accelerator";
  }

  if (
    pathname === "/portal"
    || pathname.startsWith("/portal/")
    || pathname === "/api/portal"
    || pathname.startsWith("/api/portal/")
  ) {
    return "hospitality";
  }

  return null;
}

function normalizePathname(pathname: string | null | undefined) {
  if (!pathname) return null;
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function isPublicPortalRoomPath(args: {
  pathname: string | null | undefined;
  slug: string;
  roomKey: string;
}) {
  const pathname = normalizePathname(args.pathname);
  if (!pathname) return false;

  return ([
    "hospitality",
    "accelerator",
    "immigration",
  ] as const).some((runtimeFamily) => (
    buildPublicPortalPagePath({
      runtimeFamily,
      slug: args.slug,
      suffix: args.roomKey,
    }) === pathname
  ));
}

export function buildPublicPortalPagePath(args: PublicPortalRouteArgs) {
  return `${resolveCanonicalPageBase(args.runtimeFamily)}/${encodeURIComponent(args.slug)}${normalizeSuffix(args.suffix)}${buildPortalSearch(args)}`;
}

export function buildPublicPortalApiPath(args: PublicPortalRouteArgs) {
  return `${resolveCanonicalApiBase(args.runtimeFamily)}/${encodeURIComponent(args.slug)}${normalizeSuffix(args.suffix)}${buildPortalSearch(args)}`;
}

export function buildPublicPortalPageUrl(args: PublicPortalPageUrlArgs) {
  if (args.publicRouteStyle === "default_host" && args.tenantHostname) {
    return buildTenantHostUrl(
      args.tenantHostname,
      buildTenantHostedPortalPagePath(args),
      args.currentHost ?? null,
    );
  }

  const origin = getCanonicalAppOrigin(args.appOrigin ?? process.env.NEXT_PUBLIC_APP_URL ?? null);
  const path = buildPublicPortalPagePath(args);
  return origin ? new URL(path, origin).toString() : path;
}
