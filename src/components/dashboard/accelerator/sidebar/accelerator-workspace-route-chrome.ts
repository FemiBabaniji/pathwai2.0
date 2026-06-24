import { findAcceleratorWorkspacePageByRouteSegment } from "@/components/dashboard/accelerator/sidebar/accelerator-workspace-page-registry";
import {
  isAcceleratorWorkspacePageEnabled,
  type AcceleratorWorkspacePageKey,
} from "@/lib/accelerator/workspace-pages";

export type AcceleratorWorkspaceRouteChrome = {
  lockViewport: boolean;
  mobileTitle: string;
  wrapWithShell: boolean;
};

export type AcceleratorWorkspaceLayoutVariant = "dashboard" | "directory";

const DEFAULT_WORKSPACE_ROUTE_CHROME: AcceleratorWorkspaceRouteChrome = {
  lockViewport: false,
  mobileTitle: "Workspace",
  wrapWithShell: true,
};

export function readAcceleratorWorkspaceRouteChrome(
  variant: AcceleratorWorkspaceLayoutVariant,
  segments: readonly string[],
  enabledPages?: readonly AcceleratorWorkspacePageKey[],
): AcceleratorWorkspaceRouteChrome {
  if (variant === "directory") {
    return {
      lockViewport: true,
      mobileTitle: "Directory",
      wrapWithShell: true,
    };
  }

  const dashboardSegment = segments.find((segment) => (
    segment.length > 0 && !segment.startsWith("(")
  ));
  if (!dashboardSegment) {
    return DEFAULT_WORKSPACE_ROUTE_CHROME;
  }

  const matchedPage = findAcceleratorWorkspacePageByRouteSegment(dashboardSegment);
  if (matchedPage && !isAcceleratorWorkspacePageEnabled(enabledPages, matchedPage.key)) {
    return {
      ...DEFAULT_WORKSPACE_ROUTE_CHROME,
      wrapWithShell: false,
    };
  }

  return matchedPage?.chrome ?? DEFAULT_WORKSPACE_ROUTE_CHROME;
}
