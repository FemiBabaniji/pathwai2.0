"use client";

import type { ReactNode } from "react";
import { AcceleratorWorkspaceShell } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceShell";
import type { AcceleratorSidebarCountKey } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarFrame";
import type { AcceleratorWorkspacePageKey } from "@/lib/accelerator/workspace-pages";

export type PortalWorkspaceShellProps = {
  askNavBadge?: ReactNode;
  children: ReactNode;
  tenantName: string;
  tenantSlug: string;
  directoryHref: string;
  askHref?: string | null;
  campaignsHref?: string | null;
  resultsHref?: string | null;
  requestsHref?: string | null;
  questionnairesHref?: string | null;
  smartIntakesHref?: string | null;
  settingsHref?: string | null;
  counts?: Partial<Record<AcceleratorSidebarCountKey, number | string>>;
  enabledPages?: readonly AcceleratorWorkspacePageKey[];
  showRouteProgress?: boolean;
  sidebarFooter?: ReactNode;
  sidebarSections?: ReactNode;
  workspaceSubtitle?: ReactNode;
  lockViewport?: boolean;
  mobileTitle?: string;
  showMobileNavTriggerBar?: boolean;
};

export function PortalWorkspaceShell(props: PortalWorkspaceShellProps) {
  return (
    <AcceleratorWorkspaceShell
      askNavBadge={props.askNavBadge}
      askHref={props.askHref === undefined ? null : props.askHref}
      recordsHref={null}
      tenantName={props.tenantName}
      tenantSlug={props.tenantSlug}
      directoryHref={props.directoryHref}
      enabledPages={props.enabledPages}
      campaignsHref={props.campaignsHref}
      resultsHref={props.resultsHref}
      requestsHref={props.requestsHref === undefined ? null : props.requestsHref}
      questionnairesHref={props.questionnairesHref}
      smartIntakesHref={props.smartIntakesHref}
      settingsHref={props.settingsHref}
      counts={props.counts}
      showRouteProgress={props.showRouteProgress}
      sidebarFooter={props.sidebarFooter}
      sidebarSections={props.sidebarSections}
      workspaceSubtitle={props.workspaceSubtitle}
      lockViewport={props.lockViewport}
      mobileTitle={props.mobileTitle}
      showMobileNavTriggerBar={props.showMobileNavTriggerBar}
    >
      {props.children}
    </AcceleratorWorkspaceShell>
  );
}
