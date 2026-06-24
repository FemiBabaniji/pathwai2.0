"use client";

import type { ReactNode } from "react";
import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";
import type { PortalDocumentsRenderEntry } from "@/lib/portal-system/documents";
import {
  AcceleratorDocumentsWorkspacePage,
  type DocumentsWorkspaceBranding,
} from "@/components/accelerator/shell/AcceleratorDocumentsWorkspacePage";
import type { PortalControllerContext } from "@/lib/controller/types";

export type { DocumentsWorkspaceBranding };

export type PortalDocumentsWorkspaceSurfaceProps = {
  documents: PortalDocumentsRenderEntry;
  controllerContext?: PortalControllerContext | null;
  founderName?: string | null;
  startupName?: string | null;
  onBack?: (() => void) | null;
  showBackButton?: boolean;
  branding?: DocumentsWorkspaceBranding | null;
  headerActions?: ReactNode;
  onItemOpen?: ((item: DocumentsExplorerItem) => void) | null;
  linkTarget?: "_blank" | "_self";
  downloadLinks?: boolean;
};

export function PortalDocumentsWorkspaceSurface({
  documents,
  controllerContext,
  founderName = null,
  startupName = null,
  onBack = null,
  showBackButton = false,
  branding = null,
  headerActions = null,
  onItemOpen = null,
  linkTarget = "_blank",
  downloadLinks = false,
}: PortalDocumentsWorkspaceSurfaceProps) {
  return (
    <AcceleratorDocumentsWorkspacePage
      documents={documents}
      controllerContext={controllerContext}
      founderName={founderName}
      startupName={startupName}
      onBack={onBack}
      showBackButton={showBackButton}
      branding={branding}
      headerActions={headerActions}
      onItemOpen={onItemOpen}
      linkTarget={linkTarget}
      downloadLinks={downloadLinks}
    />
  );
}
