"use client";

import { ArrowLeft, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import type { DocumentsExplorerItem, DocumentsRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { DocumentsWorkspaceMasthead } from "@/components/accelerator/portfolio/widgets/documents/primitives/DocumentsWorkspaceMasthead";
import { useAcceleratorPortalSkin } from "./accelerator-portal-skin";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import { WidgetLibraryDemoDocumentsRail } from "./WidgetLibraryDemoDocumentsRail";
import { usePortalControllerDispatch } from "./usePortalControllerDispatch";

export type DocumentsWorkspaceBranding = {
  badgePrimaryLabel?: string | null;
  badgeSecondaryLabel?: string | null;
  libraryLabel?: string | null;
  showExplorerHeader?: boolean;
  showHeroSection?: boolean;
  showWorkspaceHeader?: boolean;
  subtitle?: string | null;
  title?: string | null;
};

function resolveWorkspaceBadgeLabels(brandName: string) {
  if (/u of t|uoft|toronto/i.test(brandName) && /black founders network|bfn/i.test(brandName)) {
    return {
      badgePrimaryLabel: "U of T",
      badgeSecondaryLabel: "BFN Incubator",
    };
  }

  return {
    badgePrimaryLabel: brandName,
    badgeSecondaryLabel: null,
  };
}

export function AcceleratorEditorialDocumentsWorkspacePage({
  documents,
  controllerContext,
  founderName,
  startupName,
  onBack,
  showBackButton = true,
  branding,
  headerActions = null,
  onItemOpen = null,
  linkTarget = "_blank",
  downloadLinks = false,
}: {
  documents: DocumentsRenderEntry;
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
}) {
  void startupName;
  const founderEditing = useFounderPortalEditing();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const { brandName } = useAcceleratorPortalSkin();
  const defaultBadgeLabels = resolveWorkspaceBadgeLabels(brandName);
  const hasBackButton = showBackButton && Boolean(onBack);
  const title = branding?.title ?? "Documents";
  const badgePrimaryLabel = branding?.badgePrimaryLabel ?? defaultBadgeLabels.badgePrimaryLabel;
  const badgeSecondaryLabel = branding?.badgeSecondaryLabel ?? defaultBadgeLabels.badgeSecondaryLabel;
  const libraryLabel = branding?.libraryLabel ?? null;
  const showWorkspaceHeader = branding?.showWorkspaceHeader ?? false;
  const showExplorerHeader = branding?.showExplorerHeader ?? false;

  function handleBackToPortal() {
    void dispatchInteraction({
      interaction: "documents_workspace_closed",
      payload: { widgetId: "documents" },
    });
    onBack?.();
  }

  async function handleProcessDocuments() {
    void dispatchInteraction({
      interaction: "documents_workspace_process_requested",
      payload: { widgetId: "documents" },
    });
    await founderEditing.processSavedDocuments();
  }

  const explorerHeaderActions = (headerActions || founderEditing.canEdit) ? (
    <>
      {headerActions}
      {founderEditing.canEdit ? (
        <button
          type="button"
          onClick={() => {
            void handleProcessDocuments();
          }}
          disabled={founderEditing.aiPending}
          className="inline-flex items-center gap-2 rounded-full border border-[rgba(27,27,24,0.1)] bg-white px-3 py-2 text-[12px] font-medium text-[#46443E] transition hover:border-[rgba(27,27,24,0.16)] hover:text-[#1B1B18] disabled:cursor-not-allowed disabled:opacity-55"
        >
          <RefreshCw size={14} className={founderEditing.aiPending ? "animate-spin" : undefined} />
          {founderEditing.aiPending ? "Processing..." : "Process documents"}
        </button>
      ) : null}
    </>
  ) : null;

  return (
    <section className="min-w-0 bg-transparent">
      {showWorkspaceHeader ? (
        <div className="sticky top-0 z-[5] border-b border-[rgba(27,27,24,0.08)] bg-transparent px-5 py-3 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-3 py-1.5 text-[12px] font-medium text-[#46443E]">
                <span className="font-semibold text-[#1B1B18]">{badgePrimaryLabel}</span>
                {badgeSecondaryLabel ? (
                  <>
                    <span className="h-3 w-px bg-[rgba(27,27,24,0.14)]" />
                    <span>{badgeSecondaryLabel}</span>
                  </>
                ) : null}
              </div>
              <div className="flex min-w-0 items-center gap-2 text-[13px] text-[#87857C]">
                {hasBackButton ? (
                  <button
                    type="button"
                    onClick={handleBackToPortal}
                    className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-1 text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                  >
                    <ArrowLeft size={13} />
                    {founderName ?? "Founder profile"}
                  </button>
                ) : (
                  <span>{founderName ?? "Founder profile"}</span>
                )}
                <span className="text-[#B6B3A8]">/</span>
                <span className="font-medium text-[#1B1B18]">{title}</span>
              </div>
            </div>
            <div className="text-[12px] text-[#87857C]">{libraryLabel}</div>
          </div>
        </div>
      ) : null}

      <div className="mx-auto w-full max-w-[1200px] bg-transparent px-5 pb-20 pt-8 sm:px-8">
        <WidgetLibraryDemoDocumentsRail
          widget={documents}
          controllerContext={controllerContext}
          headerLead={(
            <DocumentsWorkspaceMasthead
              backLabel={hasBackButton && !showWorkspaceHeader ? "Back to portal" : null}
              onBack={hasBackButton && !showWorkspaceHeader ? handleBackToPortal : null}
            />
          )}
          layout="workspace"
          showExplorerHeader={showExplorerHeader}
          headerActions={explorerHeaderActions}
          onItemOpen={onItemOpen}
          linkTarget={linkTarget}
          downloadLinks={downloadLinks}
        />
      </div>
    </section>
  );
}
