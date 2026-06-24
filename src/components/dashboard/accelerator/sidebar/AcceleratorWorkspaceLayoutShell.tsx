"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegments } from "next/navigation";
import {
  AcceleratorWorkspaceShell,
  type AcceleratorWorkspaceShellProps,
} from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceShell";
import {
  readAcceleratorWorkspaceRouteChrome,
  type AcceleratorWorkspaceLayoutVariant,
} from "@/components/dashboard/accelerator/sidebar/accelerator-workspace-route-chrome";

export type { AcceleratorWorkspaceLayoutVariant };

type AcceleratorWorkspaceLayoutShellProps = Omit<
  AcceleratorWorkspaceShellProps,
  "children" | "lockViewport" | "mobileTitle"
> & {
  children: ReactNode;
  variant: AcceleratorWorkspaceLayoutVariant;
};

export function AcceleratorWorkspaceLayoutShell({
  children,
  showRouteProgress,
  variant,
  ...shellProps
}: AcceleratorWorkspaceLayoutShellProps) {
  const segments = useSelectedLayoutSegments();
  const routeChrome = readAcceleratorWorkspaceRouteChrome(variant, segments, shellProps.enabledPages);

  if (!routeChrome.wrapWithShell) {
    return <>{children}</>;
  }

  return (
    <AcceleratorWorkspaceShell
      {...shellProps}
      lockViewport={routeChrome.lockViewport}
      mobileTitle={routeChrome.mobileTitle}
      showRouteProgress={showRouteProgress ?? true}
    >
      {children}
    </AcceleratorWorkspaceShell>
  );
}
