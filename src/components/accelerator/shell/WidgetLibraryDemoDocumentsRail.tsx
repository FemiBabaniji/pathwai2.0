"use client";

import type { ReactNode } from "react";
import type { DocumentsRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio";
import { DocumentsExplorerView } from "@/components/accelerator/portfolio/widgets/documents/shared";

type LayoutMode = "rail" | "workspace";

export function WidgetLibraryDemoDocumentsRail({
  widget,
  controllerContext,
  headerLead = null,
  layout = "workspace",
  showExplorerHeader = true,
  headerActions = null,
  onItemOpen = null,
  linkTarget = "_blank",
  downloadLinks = false,
}: {
  widget: DocumentsRenderEntry;
  controllerContext?: PortalControllerContext | null;
  headerLead?: ReactNode;
  layout?: LayoutMode;
  showExplorerHeader?: boolean;
  headerActions?: ReactNode;
  onItemOpen?: ((item: DocumentsExplorerItem) => void) | null;
  linkTarget?: "_blank" | "_self";
  downloadLinks?: boolean;
}) {
  return (
    <DocumentsExplorerView
      items={widget.defaultState.items}
      explorer={widget.defaultState.explorer}
      controllerContext={controllerContext}
      layout={layout}
      enableUploads={layout === "workspace"}
      headerLead={headerLead}
      showExplorerHeader={showExplorerHeader}
      headerActions={headerActions}
      onItemOpen={onItemOpen}
      linkTarget={linkTarget}
      downloadLinks={downloadLinks}
    />
  );
}
