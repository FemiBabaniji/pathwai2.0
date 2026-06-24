export function buildAcceleratorDirectoryHref(args: {
  directoryBasePath: string;
  fromSlug?: string | null;
  accessPortalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  query?: string | null;
  scope?: "all" | "smart" | "pilot" | "recent" | null;
  searchMode?: "ai" | "keyword" | null;
}) {
  const [pathname, existingQuery = ""] = args.directoryBasePath.split("?");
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
