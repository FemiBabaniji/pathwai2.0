import type { DirectoryScope, DirectorySearchMode } from "./search-state";

export function buildDirectorySavedSearchLabel(args: {
  fromStartupName?: string | null;
  query?: string | null;
  scope: DirectoryScope;
  searchMode: DirectorySearchMode;
}) {
  const trimmedQuery = args.query?.trim() ?? "";
  const label = trimmedQuery.length > 0
    ? (trimmedQuery.length > 42 ? `${trimmedQuery.slice(0, 39)}...` : trimmedQuery)
    : args.scope === "pilot"
      ? "Pilot-ready"
      : args.scope === "recent"
        ? "Recently active"
        : args.scope === "smart"
          ? (args.fromStartupName?.trim()
            ? `Matches for ${args.fromStartupName.trim()}`
            : "Smart matches")
          : "All members";

  const qualifiers: string[] = [];
  if (trimmedQuery.length > 0 && args.scope !== "all" && args.scope !== "smart") {
    qualifiers.push(args.scope === "pilot" ? "Pilot-ready" : "Recently active");
  }
  if (args.searchMode === "keyword") {
    qualifiers.push("Keyword");
  }

  return qualifiers.length > 0 ? `${label} · ${qualifiers.join(" · ")}` : label;
}
