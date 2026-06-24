import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { buildPublicPortalApiPath } from "@/lib/public-runtime/shared/routes";

type PortalDocumentAccessRuntimeFamily = Extract<PortalRuntimeFamily, "accelerator" | "immigration">;

export function buildPortalDocumentAccessUrl(args: {
  slug: string;
  storagePath: string;
  token?: string | null;
  invite?: string | null;
  runtimeFamily?: PortalDocumentAccessRuntimeFamily | null;
}) {
  const path = buildPublicPortalApiPath({
    slug: args.slug,
    suffix: "profile/document-access",
    runtimeFamily: args.runtimeFamily ?? "immigration",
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

export function extractPortalDocumentStoragePath(href?: string | null) {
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
