"use client";

import type { FounderSnapshotRenderEntry } from "@/lib/accelerator/portfolio";
import { AcceleratorFounderWorkspacePage } from "@/components/accelerator/shell/AcceleratorFounderWorkspacePage";
import type { WidgetWorkspaceRendererProps } from "../types";
import { findWorkspaceWidget } from "../workspace-utils";

export function FounderSnapshotWorkspace({
  widget,
  model,
  dataPack,
  presentation,
  controllerContext,
  onBack,
}: WidgetWorkspaceRendererProps) {
  return (
    <AcceleratorFounderWorkspacePage
      dataPack={dataPack}
      presentation={presentation}
      founderIdentity={findWorkspaceWidget(model.widgets, "founder_identity")}
      founderSnapshot={widget as FounderSnapshotRenderEntry}
      ventureSummary={findWorkspaceWidget(model.widgets, "venture_summary")}
      ventureWebsite={findWorkspaceWidget(model.widgets, "venture_website")}
      documents={findWorkspaceWidget(model.widgets, "documents")}
      introVideo={findWorkspaceWidget(model.widgets, "intro_video")}
      latestActivity={findWorkspaceWidget(model.widgets, "latest_activity")}
      contact={findWorkspaceWidget(model.widgets, "contact")}
      controllerContext={controllerContext}
      onBack={onBack}
      onOpenVenture={undefined}
      showBackButton={Boolean(onBack)}
    />
  );
}
