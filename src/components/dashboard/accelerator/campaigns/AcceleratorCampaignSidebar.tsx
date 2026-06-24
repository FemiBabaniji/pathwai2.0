"use client";

import { AcceleratorSidebarSavedSearchesSection } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSavedSearchesSection";
import {
  WorkspaceSidebarFrame,
  buildAcceleratorWorkspaceSidebarPrimaryItems,
  buildAcceleratorWorkspaceSidebarSecondaryItems,
} from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarFrame";
import type { AcceleratorWorkspacePageKey } from "@/lib/accelerator/workspace-pages";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";

export function AcceleratorCampaignSidebar({
  campaignsHref,
  counts,
  directoryHref,
  enabledPages,
  questionnairesHref,
  resultsHref,
  savedSearches,
  settingsHref,
  tenantName,
  tenantSlug,
}: {
  campaignsHref: string;
  counts?: Partial<Record<"directory" | "campaigns" | "matches" | "activity" | "questionnaires" | "results", number | string>>;
  directoryHref: string;
  enabledPages?: readonly AcceleratorWorkspacePageKey[];
  questionnairesHref?: string | null;
  resultsHref?: string | null;
  savedSearches?: readonly { href: string; label: string }[];
  settingsHref?: string | null;
  tenantName: string;
  tenantSlug: string;
}) {
  const workspacePaths = buildAcceleratorWorkspacePaths(tenantSlug);

  return (
    <WorkspaceSidebarFrame
      counts={counts}
      footer={null}
      primaryItems={buildAcceleratorWorkspaceSidebarPrimaryItems({
        askHref: workspacePaths.ask,
        campaignsHref,
        directoryHref,
        enabledPages,
        recordsHref: workspacePaths.records,
        questionnairesHref,
        requestsHref: workspacePaths.requests,
        resultsHref,
      })}
      secondaryItems={buildAcceleratorWorkspaceSidebarSecondaryItems({
        enabledPages,
        settingsHref,
      })}
      sidebarSections={savedSearches ? (
        <AcceleratorSidebarSavedSearchesSection
          savedSearches={savedSearches}
          tenantSlug={tenantSlug}
        />
      ) : null}
      tenantName={tenantName}
      tenantSlug={tenantSlug}
    />
  );
}
