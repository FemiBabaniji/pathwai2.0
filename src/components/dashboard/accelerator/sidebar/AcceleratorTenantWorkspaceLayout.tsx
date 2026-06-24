"use client";

import type { ReactNode } from "react";
import { AcceleratorSidebarSavedSearchesSection } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSavedSearchesSection";
import { AcceleratorSidebarSessionFooter } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSessionFooter";
import {
  AcceleratorWorkspaceLayoutShell,
  type AcceleratorWorkspaceLayoutVariant,
} from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceLayoutShell";
import { useAcceleratorWorkspaceShellData } from "@/components/dashboard/accelerator/sidebar/useAcceleratorWorkspaceShellData";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import type { CachedAcceleratorWorkspaceShellSnapshot } from "@/lib/accelerator/workspace-shell";

function buildFallbackTenantName(tenantSlug: string) {
  return tenantSlug
    .trim()
    .split("-")
    .filter(Boolean)
    .map((segment) => segment[0]?.toUpperCase() + segment.slice(1))
    .join(" ")
    || "Workspace";
}

export function AcceleratorTenantWorkspaceLayout({
  children,
  initialShellSnapshot,
  tenantSlug,
  variant,
}: {
  children?: ReactNode;
  initialShellSnapshot?: CachedAcceleratorWorkspaceShellSnapshot;
  tenantSlug: string;
  variant: AcceleratorWorkspaceLayoutVariant;
}) {
  const { resolved, shell } = useAcceleratorWorkspaceShellData(tenantSlug, initialShellSnapshot);
  if (resolved && !shell) {
    return children;
  }

  const workspacePaths = buildAcceleratorWorkspacePaths(tenantSlug);
  const resolvedShell = shell ?? {
    askHref: workspacePaths.ask,
    campaignsHref: null,
    counts: {
      ask: 0,
      campaigns: 0,
      directory: 0,
      gated: 0,
      questionnaires: 0,
      requests: 0,
    },
    directoryHref: workspacePaths.directory,
    enabledPages: undefined,
    solutionsHref: null,
    questionnairesHref: null,
    requestsHref: workspacePaths.requests,
    resultsHref: workspacePaths.results,
    sessionUserEmail: null,
    sessionUserName: null,
    settingsHref: null,
    tenantName: buildFallbackTenantName(tenantSlug),
    tenantSlug,
    workspaceSubtitle: null,
  };

  const {
    sessionUserEmail,
    sessionUserName,
    ...sidebarProps
  } = resolvedShell;

  return (
    <AcceleratorWorkspaceLayoutShell
      {...sidebarProps}
      variant={variant}
      sidebarFooter={shell ? (
        <AcceleratorSidebarSessionFooter
          sessionUserEmail={sessionUserEmail}
          sessionUserName={sessionUserName}
        />
      ) : null}
      sidebarSections={<AcceleratorSidebarSavedSearchesSection tenantSlug={tenantSlug} />}
    >
      {children}
    </AcceleratorWorkspaceLayoutShell>
  );
}
