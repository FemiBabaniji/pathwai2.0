import { BFN_ACCELERATOR_TENANT_SLUG } from "@/lib/accelerator/bfn/defaults";
import {
  isDirectoryScope,
  isDirectorySearchMode,
  type DirectoryScope,
  type DirectorySearchMode,
} from "@/lib/accelerator/network-directory/search-state";

type SearchParamValue = string | string[] | undefined;

export type BfnDirectorySearchParams = {
  tenant?: SearchParamValue;
  from?: SearchParamValue;
  portal?: SearchParamValue;
  token?: SearchParamValue;
  invite?: SearchParamValue;
  q?: SearchParamValue;
  scope?: SearchParamValue;
  mode?: SearchParamValue;
};

export type BfnDirectoryRequestParams = {
  fromSlug: string | null;
  accessPortalSlug: string | null;
  token: string | null;
  invite: string | null;
  query: string | null;
  scope: DirectoryScope | null;
  searchMode: DirectorySearchMode | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readParamValue(value: SearchParamValue) {
  return readString(Array.isArray(value) ? value[0] : value);
}

export function parseBfnDirectoryRequestParams(
  searchParams: BfnDirectorySearchParams,
): BfnDirectoryRequestParams {
  const fromSlug = readParamValue(searchParams.from);
  const accessPortalSlug = readParamValue(searchParams.portal) ?? fromSlug;
  const scope = readParamValue(searchParams.scope);
  const searchMode = readParamValue(searchParams.mode);

  return {
    fromSlug,
    accessPortalSlug,
    token: readParamValue(searchParams.token),
    invite: readParamValue(searchParams.invite),
    query: readParamValue(searchParams.q),
    scope: isDirectoryScope(scope) ? scope : null,
    searchMode: isDirectorySearchMode(searchMode) ? searchMode : null,
  };
}

export function buildBfnDirectoryHref(args: {
  basePath?: string;
  fromSlug?: string | null;
  accessPortalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  query?: string | null;
  scope?: DirectoryScope | null;
  searchMode?: DirectorySearchMode | null;
}) {
  const basePath = args.basePath?.trim() || `/${BFN_ACCELERATOR_TENANT_SLUG}/directory`;
  const [pathname, existingQuery = ""] = basePath.split("?");
  const search = new URLSearchParams(existingQuery);

  if (args.accessPortalSlug) {
    search.set("portal", args.accessPortalSlug);
  } else {
    search.delete("portal");
  }

  if (args.fromSlug) {
    search.set("from", args.fromSlug);
  } else {
    search.delete("from");
  }

  if (args.token) {
    search.set("token", args.token);
  } else {
    search.delete("token");
  }

  if (args.invite) {
    search.set("invite", args.invite);
  } else {
    search.delete("invite");
  }

  if (args.query) {
    search.set("q", args.query);
  } else {
    search.delete("q");
  }

  if (args.scope && args.scope !== "all") {
    search.set("scope", args.scope);
  } else {
    search.delete("scope");
  }

  if (args.searchMode && args.searchMode !== "ai") {
    search.set("mode", args.searchMode);
  } else {
    search.delete("mode");
  }

  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}
