import { buildTenantPortalApiPath } from "@/lib/accelerator/portal-routes";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";

type FounderDocumentAccessRuntimeFamily = Extract<PortalRuntimeFamily, "accelerator" | "immigration">;

export function buildFounderPortalDocumentAccessUrl(args: {
  slug: string;
  storagePath: string;
  token?: string | null;
  invite?: string | null;
  runtimeFamily?: FounderDocumentAccessRuntimeFamily | null;
  productPresetKey?: string | null;
}) {
  const path = buildTenantPortalApiPath({
    slug: args.slug,
    suffix: args.runtimeFamily === "immigration"
      ? "profile/document-access"
      : "founder-profile/document-access",
    runtimeFamily: args.runtimeFamily ?? null,
    productPresetKey: args.productPresetKey ?? null,
  });
  const url = new URL(path, "http://localhost");
  url.searchParams.set("path", args.storagePath);
  if (args.token) url.searchParams.set("token", args.token);
  if (args.invite) url.searchParams.set("invite", args.invite);
  return `${url.pathname}${url.search}`;
}

function normalizeStoragePath(pathname: string, prefix: string) {
  if (!pathname.startsWith(prefix)) return null;
  const normalized = pathname.slice(prefix.length).replace(/^\/+/, "");
  return normalized.length > 0 ? decodeURIComponent(normalized) : null;
}

export function extractFounderDocumentStoragePath(href?: string | null) {
  if (!href) return null;

  try {
    const parsed = new URL(href, "http://localhost");
    const fromQuery = parsed.searchParams.get("path");
    if (fromQuery && fromQuery.trim().length > 0) {
      return fromQuery.trim();
    }

    return normalizeStoragePath(parsed.pathname, "/storage/v1/object/public/engagement-files/")
      ?? normalizeStoragePath(parsed.pathname, "/storage/v1/object/sign/engagement-files/")
      ?? normalizeStoragePath(parsed.pathname, "/storage/v1/object/authenticated/engagement-files/");
  } catch {
    return null;
  }
}

export function resolveFounderDocumentUrls(args: {
  dataPack: AcceleratorDataPack;
  slug?: string | null;
  token?: string | null;
  invite?: string | null;
  runtimeFamily?: FounderDocumentAccessRuntimeFamily | null;
  productPresetKey?: string | null;
}) {
  const portalSlug = args.slug?.trim();
  if (!portalSlug) {
    return args.dataPack;
  }

  const resolveUrl = (storagePath?: string | null, fallbackHref?: string | null) => {
    const resolvedStoragePath = storagePath ?? extractFounderDocumentStoragePath(fallbackHref);
    if (!resolvedStoragePath) return fallbackHref ?? null;
    return buildFounderPortalDocumentAccessUrl({
      slug: portalSlug,
      storagePath: resolvedStoragePath,
      token: args.token ?? null,
      invite: args.invite ?? null,
      runtimeFamily: args.runtimeFamily ?? null,
      productPresetKey: args.productPresetKey ?? null,
    });
  };

  return {
    ...args.dataPack,
    documents: {
      deck: args.dataPack.documents.deck
        ? {
            ...args.dataPack.documents.deck,
            href: resolveUrl(args.dataPack.documents.deck.storagePath, args.dataPack.documents.deck.href),
            thumbnailUrl: resolveUrl(
              args.dataPack.documents.deck.thumbnailStoragePath,
              args.dataPack.documents.deck.thumbnailUrl,
            ),
          }
        : null,
      resources: args.dataPack.documents.resources.map((resource) => ({
        ...resource,
        href: resolveUrl(resource.storagePath, resource.href),
        thumbnailUrl: resolveUrl(resource.thumbnailStoragePath, resource.thumbnailUrl),
      })),
    },
  } satisfies AcceleratorDataPack;
}
