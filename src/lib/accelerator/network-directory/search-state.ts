export const DIRECTORY_SEARCH_MODES = ["ai", "keyword"] as const;
export type DirectorySearchMode = (typeof DIRECTORY_SEARCH_MODES)[number];

export const DIRECTORY_SCOPES = ["all", "smart", "pilot", "recent"] as const;
export type DirectoryScope = (typeof DIRECTORY_SCOPES)[number];

export function isDirectorySearchMode(value: string | null | undefined): value is DirectorySearchMode {
  return typeof value === "string" && DIRECTORY_SEARCH_MODES.includes(value as DirectorySearchMode);
}

export function isDirectoryScope(value: string | null | undefined): value is DirectoryScope {
  return typeof value === "string" && DIRECTORY_SCOPES.includes(value as DirectoryScope);
}
