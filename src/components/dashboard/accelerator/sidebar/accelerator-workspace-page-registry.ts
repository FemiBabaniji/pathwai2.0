import { Activity, Bookmark, FileText, Files, LayoutList, Search, Send, Settings2, Sparkles, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import {
  ACCELERATOR_WORKSPACE_PAGE_KEYS,
  type AcceleratorWorkspacePageKey,
  isAcceleratorWorkspacePageEnabled,
} from "@/lib/accelerator/workspace-pages";

export type AcceleratorSidebarCountKey = "activity" | "campaigns" | "directory" | "records" | "matches" | "requests" | "results" | "questionnaires" | "ask" | "gated";

export type { AcceleratorWorkspacePageKey } from "@/lib/accelerator/workspace-pages";

export type AcceleratorWorkspacePageDefinition = {
  key: AcceleratorWorkspacePageKey;
  pathKey: AcceleratorWorkspacePageKey;
  routeSegment: string | null;
  navSection: "primary" | "secondary";
  icon: LucideIcon;
  label: string;
  countKey?: AcceleratorSidebarCountKey;
  chrome: { lockViewport: boolean; mobileTitle: string; wrapWithShell: boolean };
  toolingArea: "directory" | "review" | "campaigns" | "tooling" | "knowledge" | "settings";
  actionFamily: "explore" | "queue" | "compose" | "configure";
};

export const ACCELERATOR_WORKSPACE_PAGE_DEFINITIONS = [
  {
    key: "solutions",
    pathKey: "solutions",
    routeSegment: "solutions",
    navSection: "primary",
    icon: Workflow,
    label: "Solutions",
    chrome: {
      lockViewport: false,
      mobileTitle: "Solutions",
      wrapWithShell: false,
    },
    toolingArea: "tooling",
    actionFamily: "configure",
  },
  {
    key: "results",
    pathKey: "results",
    routeSegment: "results",
    navSection: "primary",
    icon: Activity,
    label: "Operator",
    countKey: "results",
    chrome: {
      lockViewport: false,
      mobileTitle: "Results",
      wrapWithShell: true,
    },
    toolingArea: "review",
    actionFamily: "explore",
  },
  {
    key: "directory",
    pathKey: "directory",
    routeSegment: null,
    navSection: "primary",
    icon: Search,
    label: "Directory",
    countKey: "directory",
    chrome: {
      lockViewport: true,
      mobileTitle: "Directory",
      wrapWithShell: true,
    },
    toolingArea: "directory",
    actionFamily: "explore",
  },
  {
    key: "fleet",
    pathKey: "fleet",
    routeSegment: "fleet",
    navSection: "primary",
    icon: Search,
    label: "Fleet",
    chrome: {
      lockViewport: false,
      mobileTitle: "Fleet",
      wrapWithShell: true,
    },
    toolingArea: "review",
    actionFamily: "explore",
  },
  {
    key: "requests",
    pathKey: "requests",
    routeSegment: "requests",
    navSection: "primary",
    icon: LayoutList,
    label: "Requests",
    countKey: "requests",
    chrome: {
      lockViewport: true,
      mobileTitle: "Requests",
      wrapWithShell: true,
    },
    toolingArea: "review",
    actionFamily: "queue",
  },
  {
    key: "campaigns",
    pathKey: "campaigns",
    routeSegment: "campaigns",
    navSection: "primary",
    icon: Send,
    label: "Campaigns",
    countKey: "campaigns",
    chrome: {
      lockViewport: true,
      mobileTitle: "Campaigns",
      wrapWithShell: true,
    },
    toolingArea: "campaigns",
    actionFamily: "compose",
  },
  {
    key: "questionnaires",
    pathKey: "questionnaires",
    routeSegment: "questionnaires",
    navSection: "primary",
    icon: FileText,
    label: "Questionnaires",
    countKey: "questionnaires",
    chrome: {
      lockViewport: false,
      mobileTitle: "Questionnaires",
      wrapWithShell: true,
    },
    toolingArea: "tooling",
    actionFamily: "configure",
  },
  {
    key: "smartIntakes",
    pathKey: "smartIntakes",
    routeSegment: "smart-intakes",
    navSection: "primary",
    icon: Files,
    label: "Smart Intakes",
    chrome: {
      lockViewport: false,
      mobileTitle: "Smart Intakes",
      wrapWithShell: false,
    },
    toolingArea: "tooling",
    actionFamily: "configure",
  },
  {
    key: "records",
    pathKey: "records",
    routeSegment: "records",
    navSection: "primary",
    icon: Bookmark,
    label: "Records",
    countKey: "records",
    chrome: {
      lockViewport: false,
      mobileTitle: "Records",
      wrapWithShell: true,
    },
    toolingArea: "knowledge",
    actionFamily: "explore",
  },
  {
    key: "ask",
    pathKey: "ask",
    routeSegment: "ask",
    navSection: "primary",
    icon: Sparkles,
    label: "Ask",
    countKey: "ask",
    chrome: {
      lockViewport: false,
      mobileTitle: "Ask",
      wrapWithShell: true,
    },
    toolingArea: "tooling",
    actionFamily: "configure",
  },
  {
    key: "rollout",
    pathKey: "rollout",
    routeSegment: "rollout",
    navSection: "primary",
    icon: Sparkles,
    label: "Rollout",
    chrome: {
      lockViewport: false,
      mobileTitle: "Rollout",
      wrapWithShell: true,
    },
    toolingArea: "tooling",
    actionFamily: "configure",
  },
  {
    key: "settings",
    pathKey: "settings",
    routeSegment: "settings",
    navSection: "secondary",
    icon: Settings2,
    label: "Settings",
    countKey: "gated",
    chrome: {
      lockViewport: false,
      mobileTitle: "Settings",
      wrapWithShell: true,
    },
    toolingArea: "settings",
    actionFamily: "configure",
  },
] as const satisfies readonly AcceleratorWorkspacePageDefinition[];

function filterEnabledWorkspacePages(
  pages: readonly AcceleratorWorkspacePageDefinition[],
  enabledPages?: readonly AcceleratorWorkspacePageKey[],
) {
  const pageOrder = enabledPages ?? ACCELERATOR_WORKSPACE_PAGE_KEYS;
  const pageByKey = new Map(pages.map((page) => [page.key, page]));
  return pageOrder.flatMap((pageKey) => {
    const page = pageByKey.get(pageKey);
    return page ? [page] : [];
  });
}

export function listAcceleratorWorkspacePages(
  section?: AcceleratorWorkspacePageDefinition["navSection"],
  enabledPages?: readonly AcceleratorWorkspacePageKey[],
): readonly AcceleratorWorkspacePageDefinition[] {
  const pages = section
    ? ACCELERATOR_WORKSPACE_PAGE_DEFINITIONS.filter((page) => page.navSection === section)
    : ACCELERATOR_WORKSPACE_PAGE_DEFINITIONS;

  return filterEnabledWorkspacePages(pages, enabledPages);
}

export function findAcceleratorWorkspacePageByRouteSegment(
  routeSegment: string | null | undefined,
  enabledPages?: readonly AcceleratorWorkspacePageKey[],
) {
  if (!routeSegment) {
    return null;
  }

  const page = ACCELERATOR_WORKSPACE_PAGE_DEFINITIONS.find((entry) => entry.routeSegment === routeSegment) ?? null;
  return page && (!enabledPages || enabledPages.includes(page.key)) ? page : null;
}

export function findAcceleratorWorkspacePageByPathKey(
  pathKey: keyof Pick<AcceleratorWorkspacePaths, "ask" | "campaigns" | "directory" | "solutions" | "fleet" | "records" | "questionnaires" | "requests" | "results" | "rollout" | "settings" | "smartIntakes">,
  enabledPages?: readonly AcceleratorWorkspacePageKey[],
) {
  const page = ACCELERATOR_WORKSPACE_PAGE_DEFINITIONS.find((entry) => entry.pathKey === pathKey) ?? null;
  return page && isAcceleratorWorkspacePageEnabled(enabledPages, page.key) ? page : null;
}
