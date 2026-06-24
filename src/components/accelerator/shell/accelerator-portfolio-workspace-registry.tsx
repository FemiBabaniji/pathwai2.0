"use client";

import type { ReactNode } from "react";
import type {
  ContactRenderEntry,
  DocumentsRenderEntry,
  FounderIdentityRenderEntry,
  FounderSnapshotRenderEntry,
  IntroVideoRenderEntry,
  LatestActivityRenderEntry,
  MetricStripRenderEntry,
  ProgramGoalsRenderEntry,
  VentureSummaryRenderEntry,
  VentureWebsiteRenderEntry,
} from "@/lib/accelerator/portfolio/render-model/shared";
import {
  getAcceleratorPortfolioModuleSchema,
  listAcceleratorPortfolioModuleSchemas,
} from "@/lib/accelerator/portfolio/module-schema";
import type { AcceleratorPortfolioWorkspaceRouteKey } from "@/lib/accelerator/portfolio/module-behavior";
import type { PortfolioRenderModel } from "@/lib/accelerator/portfolio/schema-render";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema-core";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type {
  AcceleratorWidgetSet,
  AcceleratorWidgetSetKey,
} from "@/lib/accelerator/productization";
import type { PortalControllerContext } from "@/lib/controller/types";
import { DocumentsWorkspace } from "../portfolio/widgets/documents/workspace";
import { FounderNoteDrilldownPage } from "./founder-note-drawer/FounderNoteDrilldownPage";
import { AcceleratorVentureWorkspacePage } from "./AcceleratorVentureWorkspacePage";

export type AcceleratorPortfolioWorkspaceRouteRegistration = {
  buildInteractionPayload: () => Record<string, unknown>;
  enabled: boolean;
  interaction: string | null;
  routeKey: AcceleratorPortfolioWorkspaceRouteKey;
  widgetId: PortfolioWidgetId;
  render: (args: { onBack: () => void; onOpenWidgetSurface: (widgetId: PortfolioWidgetId) => void }) => ReactNode;
};

type AcceleratorPortfolioWorkspaceRegistryArgs = {
  contact: ContactRenderEntry | null;
  controllerContext?: PortalControllerContext | null;
  dataPack: AcceleratorDataPack;
  directoryWorkspaceContent?: ReactNode | null;
  documents: DocumentsRenderEntry | null;
  founderIdentity: FounderIdentityRenderEntry | null;
  founderSnapshot: FounderSnapshotRenderEntry | null;
  introVideo: IntroVideoRenderEntry | null;
  latestActivity: LatestActivityRenderEntry | null;
  metricStrip: MetricStripRenderEntry | null;
  model: PortfolioRenderModel;
  presentation: AcceleratorPresentation;
  programGoals: ProgramGoalsRenderEntry | null;
  resolvedWidgetSet?: AcceleratorWidgetSet | null;
  ventureSummary: VentureSummaryRenderEntry | null;
  ventureWebsite: VentureWebsiteRenderEntry | null;
};

type AcceleratorPortfolioWorkspaceUiRegistration = {
  buildInteractionPayload: (args: AcceleratorPortfolioWorkspaceRegistryArgs) => Record<string, unknown>;
  enabled: (args: AcceleratorPortfolioWorkspaceRegistryArgs) => boolean;
  render: (
    args: AcceleratorPortfolioWorkspaceRegistryArgs,
    controls: { onBack: () => void; onOpenWidgetSurface: (widgetId: PortfolioWidgetId) => void },
  ) => ReactNode;
};

const ACCELERATOR_PORTFOLIO_WORKSPACE_UI_REGISTRY: Record<
  "founder_snapshot" | "venture_summary" | "documents",
  AcceleratorPortfolioWorkspaceUiRegistration
> = {
  founder_snapshot: {
    enabled: (args) => Boolean(args.founderSnapshot),
    buildInteractionPayload: (args) => ({
      widgetId: "founder_snapshot",
      founderName: args.founderIdentity?.defaultState.founderName
        ?? args.founderSnapshot?.defaultState.title
        ?? null,
    }),
    render: (args, controls) => (
      <FounderNoteDrilldownPage
        dataPack={args.dataPack}
        founderSnapshot={args.founderSnapshot}
        founderIdentity={args.founderIdentity}
        contact={args.contact}
        controllerContext={args.controllerContext}
        onBack={controls.onBack}
      />
    ),
  },
  venture_summary: {
    enabled: (args) => Boolean(args.ventureSummary),
    buildInteractionPayload: (args) => ({
      widgetId: "venture_summary",
      ventureName: args.ventureSummary?.defaultState.title ?? null,
    }),
    render: (args, controls) => (
      <AcceleratorVentureWorkspacePage
        dataPack={args.dataPack}
        presentation={args.presentation}
        founderIdentity={args.founderIdentity}
        ventureSummary={args.ventureSummary!}
        ventureWebsite={args.ventureWebsite}
        documents={args.documents}
        introVideo={args.introVideo}
        metricStrip={args.metricStrip}
        programGoals={args.programGoals}
        latestActivity={args.latestActivity}
        contact={args.contact}
        controllerContext={args.controllerContext}
        onBack={controls.onBack}
      />
    ),
  },
  documents: {
    enabled: (args) => Boolean(args.documents),
    buildInteractionPayload: (args) => ({
      widgetId: "documents",
      documentCount: args.documents?.defaultState.items.length ?? 0,
    }),
    render: (args, controls) => (
      <DocumentsWorkspace
        widget={args.documents!}
        model={args.model as Parameters<typeof DocumentsWorkspace>[0]["model"]}
        dataPack={args.dataPack}
        presentation={args.presentation}
        controllerContext={args.controllerContext}
        onBack={controls.onBack}
      />
    ),
  },
};

export function resolveAcceleratorPortfolioWidgetOpenContract(widgetId: PortfolioWidgetId) {
  const schema = getAcceleratorPortfolioModuleSchema(widgetId);

  return {
    interaction: schema.behavior.openInteraction,
    openBehavior: schema.behavior.openBehavior,
    supportsExpandedSurface: schema.behavior.supportsExpandedSurface,
    workspaceRoute: schema.behavior.workspaceRoute,
  };
}

function buildDisabledWorkspaceRouteRegistration(
  routeKey: AcceleratorPortfolioWorkspaceRouteKey,
): AcceleratorPortfolioWorkspaceRouteRegistration {
  return {
    routeKey,
    widgetId: "founder_identity",
    interaction: null,
    enabled: false,
    buildInteractionPayload: () => ({}),
    render: () => null,
  };
}

export function buildAcceleratorPortfolioWorkspaceRegistry(
  args: AcceleratorPortfolioWorkspaceRegistryArgs,
): Record<AcceleratorPortfolioWorkspaceRouteKey, AcceleratorPortfolioWorkspaceRouteRegistration> {
  const widgetSet = args.resolvedWidgetSet ?? (args.model.layoutId as AcceleratorWidgetSetKey);
  const registrations: Record<
    AcceleratorPortfolioWorkspaceRouteKey,
    AcceleratorPortfolioWorkspaceRouteRegistration
  > = {
    directory_workspace: buildDisabledWorkspaceRouteRegistration("directory_workspace"),
    founder_workspace: buildDisabledWorkspaceRouteRegistration("founder_workspace"),
    venture_workspace: buildDisabledWorkspaceRouteRegistration("venture_workspace"),
    documents_workspace: buildDisabledWorkspaceRouteRegistration("documents_workspace"),
  };

  if (args.directoryWorkspaceContent) {
    registrations.directory_workspace = {
      routeKey: "directory_workspace",
      widgetId: "founder_identity",
      interaction: null,
      enabled: true,
      buildInteractionPayload: () => ({
        originPortalSlug: args.controllerContext?.originPortalSlug ?? args.controllerContext?.portalSlug ?? null,
        portalSlug: args.controllerContext?.portalSlug ?? null,
      }),
      render: () => args.directoryWorkspaceContent,
    };
  }

  for (const schema of listAcceleratorPortfolioModuleSchemas(widgetSet)) {
    const routeKey = schema.behavior.workspaceRoute;
    if (!routeKey) {
      continue;
    }

    const uiRegistration = ACCELERATOR_PORTFOLIO_WORKSPACE_UI_REGISTRY[
      schema.id as keyof typeof ACCELERATOR_PORTFOLIO_WORKSPACE_UI_REGISTRY
    ];
    if (!uiRegistration) {
      continue;
    }

    registrations[routeKey] = {
      routeKey,
      widgetId: schema.id,
      interaction: schema.behavior.openInteraction,
      enabled: uiRegistration.enabled(args),
      buildInteractionPayload: () => uiRegistration.buildInteractionPayload(args),
      render: (controls) => uiRegistration.render(args, controls),
    };
  }

  return registrations;
}
