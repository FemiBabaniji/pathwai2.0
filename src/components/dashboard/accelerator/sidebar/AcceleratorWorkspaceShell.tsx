"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { RouteProgressStrip } from "@/components/accelerator/loading/RouteProgressStrip";
import {
  finishBfnRouteTransition,
  startBfnRouteTransition,
} from "@/components/accelerator/loading/bfn-loading-controller";
import {
  WorkspaceSidebarFrame,
  buildAcceleratorWorkspaceSidebarPrimaryItems,
  buildAcceleratorWorkspaceSidebarSecondaryItems,
  type AcceleratorSidebarCountKey,
} from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarFrame";
import { AcceleratorMobileNavigationTrigger } from "@/components/dashboard/accelerator/sidebar/AcceleratorMobileNavigationTrigger";
import { AcceleratorWorkspaceNavigationProvider } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceNavigationContext";
import type { AcceleratorWorkspacePageKey } from "@/lib/accelerator/workspace-pages";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";

function AcceleratorWorkspaceRouteProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.toString();

  useEffect(() => {
    finishBfnRouteTransition();
  }, [currentSearch, pathname]);

  return <RouteProgressStrip />;
}

export type AcceleratorWorkspaceShellProps = {
  askHref?: string | null;
  askNavBadge?: ReactNode;
  campaignsHref?: string | null;
  children: ReactNode;
  counts?: Partial<Record<AcceleratorSidebarCountKey, number | string>>;
  directoryHref: string;
  enabledPages?: readonly AcceleratorWorkspacePageKey[];
  solutionsHref?: string | null;
  recordsHref?: string | null;
  lockViewport?: boolean;
  mobileTitle?: string;
  questionnairesHref?: string | null;
  requestsHref?: string | null;
  resultsHref?: string | null;
  settingsHref?: string | null;
  showMobileNavTriggerBar?: boolean;
  showRouteProgress?: boolean;
  sidebarFooter?: ReactNode;
  sidebarSections?: ReactNode;
  smartIntakesHref?: string | null;
  tenantName: string;
  tenantSlug: string;
  workspaceSubtitle?: ReactNode;
};

// eslint-disable-next-line max-lines-per-function
export function AcceleratorWorkspaceShell({
  askHref = null,
  askNavBadge,
  campaignsHref = null,
  children,
  counts = {},
  directoryHref,
  enabledPages,
  solutionsHref,
  recordsHref = null,
  lockViewport = false,
  mobileTitle = "Workspace",
  questionnairesHref = null,
  requestsHref = null,
  resultsHref = null,
  settingsHref = null,
  showMobileNavTriggerBar = true,
  showRouteProgress = false,
  sidebarFooter,
  sidebarSections,
  smartIntakesHref = null,
  tenantName,
  tenantSlug,
  workspaceSubtitle,
}: AcceleratorWorkspaceShellProps) {
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const providerValue = useMemo(() => ({
    onOpenNavigation: () => setIsNavigationOpen(true),
    onCloseNavigation: () => setIsNavigationOpen(false),
    showNavigationTrigger: !showMobileNavTriggerBar,
  }), [showMobileNavTriggerBar]);

  const workspacePaths = buildAcceleratorWorkspacePaths(tenantSlug);
  const resolvedAskHref = askHref === undefined ? workspacePaths.ask : askHref;
  const resolvedSolutionsHref = solutionsHref === undefined ? workspacePaths.solutions : solutionsHref;
  const resolvedRecordsHref = recordsHref === undefined ? workspacePaths.records : recordsHref;
  const resolvedRequestsHref = requestsHref === undefined ? workspacePaths.requests : requestsHref;
  const primaryItems = buildAcceleratorWorkspaceSidebarPrimaryItems({
    askHref: resolvedAskHref,
    askTrailingContent: askNavBadge,
    campaignsHref,
    directoryHref,
    enabledPages,
    solutionsHref: resolvedSolutionsHref,
    recordsHref: resolvedRecordsHref,
    questionnairesHref,
    requestsHref: resolvedRequestsHref,
    resultsHref,
    smartIntakesHref,
  });
  const secondaryItems = buildAcceleratorWorkspaceSidebarSecondaryItems({
    enabledPages,
    settingsMatchHrefs: [`/${tenantSlug}/admin`],
    settingsHref,
  });

  useEffect(() => {
    if (!isNavigationOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const previousTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsNavigationOpen(false);
      }
    }

    function handleResize() {
      if (window.innerWidth >= 1024) {
        setIsNavigationOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.touchAction = previousTouchAction;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [isNavigationOpen]);

  return (
    <AcceleratorWorkspaceNavigationProvider value={providerValue}>
      {showRouteProgress ? <AcceleratorWorkspaceRouteProgress /> : null}

      <main
        className={lockViewport ? "min-h-screen bg-[#FBFBFA] lg:grid lg:h-screen lg:overflow-hidden" : "min-h-screen bg-[#FBFBFA] lg:grid"}
        style={{ gridTemplateColumns: "240px minmax(0, 1fr)" }}
      >
        <WorkspaceSidebarFrame
          counts={counts}
          footer={sidebarFooter}
          isNavigationOpen={isNavigationOpen}
          onInternalNavigation={showRouteProgress ? (href) => startBfnRouteTransition({ href }) : undefined}
          onNavigate={() => setIsNavigationOpen(false)}
          primaryItems={primaryItems}
          secondaryItems={secondaryItems}
          sidebarSections={sidebarSections}
          tenantName={tenantName}
          tenantSlug={tenantSlug}
          workspaceSubtitle={workspaceSubtitle}
        />

        <div className={lockViewport ? "min-w-0 flex min-h-screen flex-col lg:h-screen lg:min-h-0 lg:overflow-hidden" : "min-w-0"}>
          {showMobileNavTriggerBar ? (
            <div className="sticky top-0 z-30 border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA]/95 backdrop-blur lg:hidden">
              <div className="flex items-center gap-3 px-4 py-3">
                <AcceleratorMobileNavigationTrigger onClick={() => setIsNavigationOpen(true)} />
                <div className="min-w-0">
                  <div className="truncate text-[11px] text-[#87857C]">{tenantName}</div>
                  <div className="truncate text-[14px] font-medium text-[#1B1B18]">{mobileTitle}</div>
                </div>
              </div>
            </div>
          ) : null}

          <div className={lockViewport ? "min-h-0 flex-1" : undefined}>
            {children}
          </div>
        </div>
      </main>

      <button
        type="button"
        aria-label="Close workspace navigation"
        aria-hidden={!isNavigationOpen}
        onClick={() => setIsNavigationOpen(false)}
        className={`fixed inset-0 z-[120] bg-[rgba(16,16,15,0.32)] backdrop-blur-[3px] transition-opacity lg:hidden ${
          isNavigationOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
    </AcceleratorWorkspaceNavigationProvider>
  );
}
