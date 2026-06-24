export type SuperAdminNavigationIconId =
  | "activity"
  | "book-open"
  | "building"
  | "connectors"
  | "history"
  | "inbox"
  | "layers"
  | "line-chart"
  | "releases"
  | "runs"
  | "solutions";

export type SuperAdminNavigationItem = {
  active?: boolean;
  count?: number | string;
  href?: string;
  iconId: SuperAdminNavigationIconId;
  id: string;
  label: string;
  variant?: "default" | "sub";
};

export type SuperAdminNavigationGroup = {
  id: string;
  items: readonly SuperAdminNavigationItem[];
  label: string;
};

export type SuperAdminNavigationModel = {
  groups: readonly SuperAdminNavigationGroup[];
  subtitle: string;
  title: string;
};

export function buildSuperAdminSolutionsNavigationModel(args: {
  activeItemId?: string;
  runbookCount?: number;
  solutionCount: number;
  tenantSlug?: string | null;
}): SuperAdminNavigationModel {
  const activeItemId = args.activeItemId ?? "solutions";
  const solutionHref = args.tenantSlug
    ? `/admin/accelerator/solutions?tenantSlug=${encodeURIComponent(args.tenantSlug)}`
    : "/admin/accelerator/solutions";
  const inboxHref = args.tenantSlug
    ? `/admin/accelerator/inbox?tenantSlug=${encodeURIComponent(args.tenantSlug)}`
    : "/admin/accelerator/inbox";
  const runbooksHref = args.tenantSlug
    ? `/admin/accelerator/runbooks?tenantSlug=${encodeURIComponent(args.tenantSlug)}`
    : "/admin/accelerator/runbooks";
  const connectorHref = args.tenantSlug
    ? `/admin/accelerator/mcp?tenantSlug=${encodeURIComponent(args.tenantSlug)}`
    : "/admin/accelerator/mcp";
  const primitivesHref = args.tenantSlug
    ? `/admin/accelerator/primitives?tenantSlug=${encodeURIComponent(args.tenantSlug)}`
    : "/admin/accelerator/primitives";
  const documentLayerHref = args.tenantSlug
    ? `/admin/accelerator/primitives?tenantSlug=${encodeURIComponent(args.tenantSlug)}&primitive=document-layer`
    : "/admin/accelerator/primitives?primitive=document-layer";
  const directoryHref = args.tenantSlug
    ? `/admin/accelerator/primitives?tenantSlug=${encodeURIComponent(args.tenantSlug)}&primitive=directory`
    : "/admin/accelerator/primitives?primitive=directory";
  return {
    title: "Super Admin",
    subtitle: "Platform control plane",
    groups: [
      {
        id: "build",
        label: "Build",
        items: [
          { active: activeItemId === "inbox", href: inboxHref, iconId: "inbox", id: "inbox", label: "Inbox" },
          { active: activeItemId === "solutions", count: args.solutionCount, href: solutionHref, iconId: "solutions", id: "solutions", label: "Solutions" },
          { count: 42, iconId: "releases", id: "releases", label: "Releases" },
          { count: 3, iconId: "runs", id: "runs", label: "Runs" },
        ],
      },
      {
        id: "resources",
        label: "Resources",
        items: [
          { iconId: "building", id: "tenants", label: "Tenants" },
          { active: activeItemId === "connectors", href: connectorHref, iconId: "connectors", id: "connectors", label: "Connectors" },
          { active: activeItemId === "primitives", href: primitivesHref, iconId: "layers", id: "primitives", label: "Primitives" },
          { active: activeItemId === "document-layer", href: documentLayerHref, iconId: "book-open", id: "document-layer", label: "Document layer", variant: "sub" },
          { active: activeItemId === "directory", href: directoryHref, iconId: "book-open", id: "directory", label: "Directory", variant: "sub" },
          { active: activeItemId === "runbooks", count: args.runbookCount, href: runbooksHref, iconId: "book-open", id: "runbooks", label: "Runbooks", variant: "sub" },
        ],
      },
      {
        id: "observe",
        label: "Observe",
        items: [
          { iconId: "activity", id: "temporal", label: "Temporal" },
          { iconId: "line-chart", id: "metrics", label: "Metrics" },
          { iconId: "history", id: "lineage", label: "Lineage" },
        ],
      },
    ],
  };
}
