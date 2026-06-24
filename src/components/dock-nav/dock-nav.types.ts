import type { ElementType, ReactNode } from "react";

export interface DockTabConfig {
  id: string;
  icon: ElementType;
  label: string;
}

export interface DockPanelRenderContext {
  close: () => void;
}

export interface DockPanelProps extends DockPanelRenderContext {
  tabId: string;
}

export interface DockNavProps {
  tabs: DockTabConfig[];
  renderPanel: (tabId: string, context: DockPanelRenderContext) => ReactNode;
  className?: string;
  defaultTabId?: string | null;
}
