"use client";

import type { ReactNode } from "react";
import type { DocumentsRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import {
  AcceleratorDocumentsWorkspacePage,
  type DocumentsWorkspaceBranding,
} from "@/components/accelerator/shell/AcceleratorDocumentsWorkspacePage";
import type { PortalControllerContext } from "@/lib/controller/types";
import type { WidgetWorkspaceRendererProps } from "../types";

export type { DocumentsWorkspaceBranding };

export type DocumentsWorkspaceSurfaceProps = {
  documents: DocumentsRenderEntry;
  controllerContext?: PortalControllerContext | null;
  founderName?: string | null;
  startupName?: string | null;
  onBack?: (() => void) | null;
  showBackButton?: boolean;
  branding?: DocumentsWorkspaceBranding | null;
  headerActions?: ReactNode;
};

export function DocumentsWorkspaceSurface({
  documents,
  controllerContext,
  founderName = null,
  startupName = null,
  onBack = null,
  showBackButton = false,
  branding = null,
  headerActions = null,
}: DocumentsWorkspaceSurfaceProps) {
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
    />
  );
}

export function DocumentsWorkspace({
  widget,
  dataPack,
  controllerContext,
  onBack,
}: WidgetWorkspaceRendererProps) {
  return (
    <DocumentsWorkspaceSurface
      documents={widget as DocumentsRenderEntry}
      controllerContext={controllerContext}
      founderName={dataPack.founder.name}
      startupName={dataPack.startup.name}
      onBack={onBack}
      showBackButton={Boolean(onBack)}
    />
  );
}
