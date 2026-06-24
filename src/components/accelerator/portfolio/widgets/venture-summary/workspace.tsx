"use client";

import type { VentureSummaryRenderEntry } from "@/lib/accelerator/portfolio";
import { AcceleratorVentureWorkspacePage } from "@/components/accelerator/shell/AcceleratorVentureWorkspacePage";
import type { WidgetWorkspaceRendererProps } from "../types";
import { findWorkspaceWidget } from "../workspace-utils";

export function VentureSummaryWorkspace({
  widget,
  model,
  dataPack,
  presentation,
  controllerContext,
  onBack,
}: WidgetWorkspaceRendererProps) {
  return (
    <AcceleratorVentureWorkspacePage
      dataPack={dataPack}
      presentation={presentation}
      founderIdentity={findWorkspaceWidget(model.widgets, "founder_identity")}
      ventureSummary={widget as VentureSummaryRenderEntry}
      ventureWebsite={findWorkspaceWidget(model.widgets, "venture_website")}
      documents={findWorkspaceWidget(model.widgets, "documents")}
      introVideo={findWorkspaceWidget(model.widgets, "intro_video")}
      metricStrip={findWorkspaceWidget(model.widgets, "metric_strip")}
      programGoals={findWorkspaceWidget(model.widgets, "program_goals")}
      latestActivity={findWorkspaceWidget(model.widgets, "latest_activity")}
      contact={findWorkspaceWidget(model.widgets, "contact")}
      controllerContext={controllerContext}
      onBack={onBack}
      showBackButton={Boolean(onBack)}
    />
  );
}
