import type { ReactNode } from "react";
import type {
  AcceleratorWorkspacePreviewViewport,
} from "../AcceleratorWorkspaceWidgetPreview";
import type {
  WorkspaceWidgetSize,
  WorkspaceWidgetTone,
} from "../AcceleratorWorkspaceBuilderTokens";

export type PortalWidgetTokenRender = (value: string | undefined) => ReactNode;

export type PortalWidgetRow = {
  checked?: boolean;
  label: string;
  value: string;
};

export type PortalWidgetCardModel = {
  appearance?: "feature" | "standard";
  avatar?: string;
  body?: string;
  caption?: string;
  chips?: readonly PortalWidgetRow[];
  headline?: string;
  icon: ReactNode;
  id: string;
  kind: "list" | "metric" | "trend";
  primitive: string;
  rows: readonly PortalWidgetRow[];
  selected?: boolean;
  size: WorkspaceWidgetSize;
  title: string;
  tone: WorkspaceWidgetTone;
  value?: string;
  viewport: AcceleratorWorkspacePreviewViewport;
};

export type PortalWidgetWorkspaceSection = {
  id: string;
  label: string;
  meta?: string;
  rows?: readonly PortalWidgetRow[];
  variant: "facts" | "links" | "pills" | "rows" | "timeline";
};

export type PortalWidgetWorkspaceModel = {
  avatar?: string;
  body?: string;
  eyebrow: string;
  metaRows?: readonly PortalWidgetRow[];
  sections: readonly PortalWidgetWorkspaceSection[];
  tags?: readonly PortalWidgetRow[];
  title: string;
  tone: WorkspaceWidgetTone;
};
