"use client";

import type { ReactNode } from "react";
import type {
  DocumentsExplorerItem,
  DocumentsExplorerModel,
  DocumentsRenderEntry,
} from "@/lib/accelerator/portfolio/render-model";
import type { PortalControllerContext } from "@/lib/controller/types";
import { buildDocumentsItemSignature } from "./explorer-helpers";
import { DocumentsExplorerController } from "./DocumentsExplorerController";
import type { ExplorerLayout } from "./surface";

export function DocumentsExplorerView({
  items,
  explorer,
  controllerContext,
  enableUploads = true,
  headerLead = null,
  layout = "workspace",
  showExplorerHeader = true,
  headerActions = null,
  onItemOpen = null,
  linkTarget = "_blank",
  downloadLinks = false,
}: {
  items: ReadonlyArray<DocumentsRenderEntry["defaultState"]["items"][number]>;
  explorer: DocumentsExplorerModel;
  controllerContext?: PortalControllerContext | null;
  enableUploads?: boolean;
  headerLead?: ReactNode;
  layout?: ExplorerLayout;
  showExplorerHeader?: boolean;
  headerActions?: ReactNode;
  onItemOpen?: ((item: DocumentsExplorerItem) => void) | null;
  linkTarget?: "_blank" | "_self";
  downloadLinks?: boolean;
}) {
  void showExplorerHeader;
  const itemSignature = buildDocumentsItemSignature(items);

  return (
    <DocumentsExplorerController
      key={itemSignature}
      items={items}
      explorer={explorer}
      controllerContext={controllerContext}
      enableUploads={enableUploads}
      headerLead={headerLead}
      layout={layout}
      itemSignature={itemSignature}
      headerActions={headerActions}
      onItemOpen={onItemOpen}
      linkTarget={linkTarget}
      downloadLinks={downloadLinks}
    />
  );
}
