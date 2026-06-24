import {
  isDirectoryScope,
  isDirectorySearchMode,
  type DirectoryScope,
  type DirectorySearchMode,
} from "@/lib/accelerator/network-directory/search-state";

export type AcceleratorDirectorySearchParams = {
  from?: string | string[];
  portal?: string | string[];
  token?: string | string[];
  invite?: string | string[];
  q?: string | string[];
  scope?: string | string[];
  mode?: string | string[];
};

export type ParsedAcceleratorDirectoryParams = {
  fromSlug: string | null;
  accessPortalSlug: string | null;
  token: string | null;
  invite: string | null;
  query: string | null;
  scope: DirectoryScope | null;
  searchMode: DirectorySearchMode | null;
};

export function readSearchValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export function parseAcceleratorDirectoryRequestParams(
  params: AcceleratorDirectorySearchParams,
): ParsedAcceleratorDirectoryParams {
  const fromSlug = readSearchValue(params.from)?.trim() || null;
  const accessPortalSlug = readSearchValue(params.portal)?.trim() || null;
  const token = readSearchValue(params.token)?.trim() || null;
  const invite = readSearchValue(params.invite)?.trim() || null;
  const query = readSearchValue(params.q)?.trim() || null;
  const rawScope = readSearchValue(params.scope)?.trim() || null;
  const rawSearchMode = readSearchValue(params.mode)?.trim() || null;

  return {
    fromSlug: fromSlug ? fromSlug.toLowerCase() : null,
    accessPortalSlug: accessPortalSlug ? accessPortalSlug.toLowerCase() : null,
    token,
    invite,
    query,
    scope: isDirectoryScope(rawScope) ? rawScope : null,
    searchMode: isDirectorySearchMode(rawSearchMode) ? rawSearchMode : null,
  };
}
