import type { ReactNode } from "react";
import { Menu, X } from "lucide-react";
import {
  workspaceLayoutClassNames,
  workspaceShellClassNames,
} from "./AcceleratorWorkspaceTokens";

export function AcceleratorWorkspaceDashboardShell({
  children,
  mobileSidebar = null,
  mobileSidebarOpen = false,
  onMobileSidebarClose,
  sidebar,
  topbar = null,
}: {
  children: ReactNode;
  mobileSidebar?: ReactNode;
  mobileSidebarOpen?: boolean;
  onMobileSidebarClose?: () => void;
  sidebar: ReactNode;
  topbar?: ReactNode;
}) {
  return (
    <main className={workspaceLayoutClassNames.main}>
      {topbar}
      {mobileSidebar ? (
        <AcceleratorWorkspaceMobileNavigationDrawer
          onClose={onMobileSidebarClose}
          open={mobileSidebarOpen}
        >
          {mobileSidebar}
        </AcceleratorWorkspaceMobileNavigationDrawer>
      ) : null}
      <div className={workspaceLayoutClassNames.mainGrid}>
        {sidebar}
        <section className={workspaceLayoutClassNames.section}>
          {children}
        </section>
      </div>
    </main>
  );
}

export function AcceleratorWorkspaceMobileNavigationButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      aria-label="Open navigation"
      className={`${workspaceLayoutClassNames.mobileNavButton} ${workspaceShellClassNames.dividerBorder}`}
      onClick={onClick}
      type="button"
    >
      <Menu size={16} />
    </button>
  );
}

export function AcceleratorWorkspaceMobileNavigationDrawer({
  children,
  onClose,
  open,
}: {
  children: ReactNode;
  onClose?: () => void;
  open: boolean;
}) {
  if (!open) return null;

  return (
    <div aria-modal="true" className={workspaceLayoutClassNames.drawerRoot} role="dialog">
      <button
        aria-label="Close navigation overlay"
        className={workspaceLayoutClassNames.drawerOverlay}
        onClick={onClose}
        type="button"
      />
      <div className={`${workspaceLayoutClassNames.drawerPanel} ${workspaceShellClassNames.dividerBorder}`}>
        <div className={`${workspaceLayoutClassNames.drawerHeader} ${workspaceShellClassNames.dividerBorder}`}>
          <span className={workspaceLayoutClassNames.drawerTitle}>Navigation</span>
          <button
            aria-label="Close navigation"
            className={workspaceLayoutClassNames.drawerCloseButton}
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AcceleratorWorkspaceBuilderSplit({
  compactEditor,
  editorCollapsed,
  editor,
  preview,
}: {
  compactEditor?: boolean;
  editorCollapsed?: boolean;
  editor: ReactNode;
  preview: ReactNode;
}) {
  return (
    <div
      className={editorCollapsed
        ? workspaceLayoutClassNames.builderSplitCollapsedEditor
        : compactEditor
          ? workspaceLayoutClassNames.builderSplitCompactEditor
          : workspaceLayoutClassNames.builderSplit}
    >
      {editor}
      {preview}
    </div>
  );
}

export function AcceleratorWorkspaceQuestionnaireShell({
  blank = false,
  children,
  previewing = false,
  styles,
}: {
  blank?: boolean;
  children: ReactNode;
  previewing?: boolean;
  styles: string;
}) {
  const stateClassName = previewing
    ? workspaceLayoutClassNames.portalBuilderQuestionnairePreviewing
    : blank
      ? workspaceLayoutClassNames.portalBuilderQuestionnaireBlank
      : "";
  return (
    <div className={[workspaceLayoutClassNames.portalBuilderQuestionnaireRoot, stateClassName].filter(Boolean).join(" ")}>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      {children}
    </div>
  );
}

export function AcceleratorWorkspacePortalBuilderFrame({
  children,
  editorExpanded,
}: {
  children: ReactNode;
  editorExpanded: boolean;
}) {
  return (
    <div className={[
      workspaceLayoutClassNames.portalBuilderFrame,
      editorExpanded ? "" : workspaceLayoutClassNames.portalBuilderFrameCollapsed,
    ].filter(Boolean).join(" ")}
    >
      {children}
    </div>
  );
}

export function AcceleratorWorkspacePortalBuilderEditorPane({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceLayoutClassNames.portalBuilderEditorPane}>{children}</div>;
}

export function AcceleratorWorkspacePortalBuilderPreviewPane({
  children,
}: {
  children: ReactNode;
}) {
  return <aside className={workspaceLayoutClassNames.portalBuilderPreviewPane} id="member-preview">{children}</aside>;
}

export function AcceleratorWorkspaceBuilderUnavailable({
  message,
}: {
  message: ReactNode;
}) {
  return (
    <div className={workspaceLayoutClassNames.unavailableShell}>
      <div className={`${workspaceLayoutClassNames.unavailableSurface} ${workspaceShellClassNames.dividerBorder}`}>
        {message}
      </div>
    </div>
  );
}

export function AcceleratorWorkspaceNotice({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={`${workspaceLayoutClassNames.notice} ${workspaceShellClassNames.dividerBorder}`}>
      {children}
    </div>
  );
}

export function AcceleratorWorkspaceScreenReaderOnly({
  children,
}: {
  children: ReactNode;
}) {
  return <div className={workspaceLayoutClassNames.screenReaderOnly}>{children}</div>;
}
