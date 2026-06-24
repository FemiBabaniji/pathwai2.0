"use client";

import type { ReactNode } from "react";
import { AcceleratorSidebarSavedSearchesSection } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSavedSearchesSection";
import {
  WorkspaceSidebarFrame,
  WorkspaceSidebarFrameBody,
  buildAcceleratorWorkspaceSidebarPrimaryItems,
  buildAcceleratorWorkspaceSidebarSecondaryItems,
  type AcceleratorSidebarCountKey,
  type AcceleratorSidebarSavedSearch,
} from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarFrame";
import type { AcceleratorWorkspacePageKey } from "@/lib/accelerator/workspace-pages";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";

export type AcceleratorTenantSidebarProps = {
  askHref?: string | null;
  askNavBadge?: ReactNode;
  campaignsHref?: string | null;
  counts?: Partial<Record<AcceleratorSidebarCountKey, number | string>>;
  directoryHref: string;
  enabledPages?: readonly AcceleratorWorkspacePageKey[];
  footer?: ReactNode;
  recordsHref?: string | null;
  isNavigationOpen?: boolean;
  onInternalNavigation?: (href: string) => void;
  onNavigate?: () => void;
  questionnairesHref?: string | null;
  requestsHref?: string | null;
  resultsHref?: string | null;
  savedSearches?: readonly AcceleratorSidebarSavedSearch[];
  settingsHref?: string | null;
  sidebarSections?: ReactNode;
  smartIntakesHref?: string | null;
  tenantName: string;
  tenantSlug: string;
  workspaceSubtitle?: ReactNode;
};

function buildTenantSidebarFrameProps(args: AcceleratorTenantSidebarProps) {
  const workspacePaths = buildAcceleratorWorkspacePaths(args.tenantSlug);
  const primaryItems = buildAcceleratorWorkspaceSidebarPrimaryItems({
    askHref: args.askHref === undefined ? workspacePaths.ask : args.askHref,
    askTrailingContent: args.askNavBadge,
    campaignsHref: args.campaignsHref,
    directoryHref: args.directoryHref,
    enabledPages: args.enabledPages,
    recordsHref: args.recordsHref === undefined ? workspacePaths.records : args.recordsHref,
    questionnairesHref: args.questionnairesHref,
    requestsHref: args.requestsHref === undefined ? workspacePaths.requests : args.requestsHref,
    resultsHref: args.resultsHref,
    smartIntakesHref: args.smartIntakesHref,
  });
  const secondaryItems = buildAcceleratorWorkspaceSidebarSecondaryItems({
    enabledPages: args.enabledPages,
    settingsMatchHrefs: [`/${args.tenantSlug}/admin`],
    settingsHref: args.settingsHref,
  });

  return {
    counts: args.counts,
    footer: args.footer,
    onInternalNavigation: args.onInternalNavigation,
    onNavigate: args.onNavigate,
    primaryItems,
    secondaryItems,
    sidebarSections: (
      <>
        <AcceleratorSidebarSavedSearchesSection
          savedSearches={args.savedSearches}
          tenantSlug={args.tenantSlug}
        />
        {args.sidebarSections}
      </>
    ),
    tenantName: args.tenantName,
    tenantSlug: args.tenantSlug,
    workspaceSubtitle: args.workspaceSubtitle,
  };
}

export function AcceleratorTenantSidebarBody(props: AcceleratorTenantSidebarProps) {
  return <WorkspaceSidebarFrameBody {...buildTenantSidebarFrameProps(props)} />;
}

export function AcceleratorTenantSidebar({
  isNavigationOpen = false,
  ...props
}: AcceleratorTenantSidebarProps) {
  return (
    <WorkspaceSidebarFrame
      {...buildTenantSidebarFrameProps(props)}
      isNavigationOpen={isNavigationOpen}
    />
  );
}
