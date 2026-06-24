import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { AcceleratorWidgetSet, AcceleratorWidgetSetKey, ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { PortfolioRenderModel } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { getPortfolioLayoutPreset, orderPortfolioWidgetsByLayout } from "@/lib/accelerator/portfolio/widget-layout";
import { buildFromAcceleratorState, buildBfnModelFromAcceleratorState } from "./legacy-adapters/accelerator-state";
import { buildFromLegacyViewModel } from "./legacy-adapters/phase-one-view-model";
import { buildBfnModelFromLegacyViewModel } from "./legacy-adapters/bfn-view-model";
import type { BfnPortfolioWidgetRenderEntry, PhaseOnePortfolioWidgetRenderEntry, PhaseOneWidgetId } from "./types";

export function buildPhaseOnePortfolioRenderModel(args:
  | {
      dataPack: AcceleratorDataPack;
      presentation: AcceleratorPresentation;
      portfolioState?: PortfolioStoredState | null;
    }
  | {
      viewModel: BfnPortfolioViewModel;
    }
) : PortfolioRenderModel<PhaseOnePortfolioWidgetRenderEntry> {
  if ("viewModel" in args) {
    return buildFromLegacyViewModel(args);
  }

  return buildFromAcceleratorState(args);
}

export function applyAcceleratorWidgetSetToModel(
  model: PortfolioRenderModel<BfnPortfolioWidgetRenderEntry>,
  widgetSet: AcceleratorWidgetSetKey | AcceleratorWidgetSet,
) : PortfolioRenderModel<BfnPortfolioWidgetRenderEntry> {
  const layoutPreset = getPortfolioLayoutPreset(widgetSet);
  const slotByWidgetId = new Map(layoutPreset.slots.map((slot) => [slot.widgetId, slot] as const));

  return {
    layoutId: layoutPreset.id,
    widgets: orderPortfolioWidgetsByLayout(
      model.widgets
        .filter((widget) => slotByWidgetId.has(widget.id))
        .map((widget) => ({
          ...widget,
          order: slotByWidgetId.get(widget.id)?.order ?? widget.order,
        })),
      widgetSet,
    ),
  };
}

export function buildAcceleratorPortfolioRenderModel(args:
  | {
      dataPack: AcceleratorDataPack;
      presentation: AcceleratorPresentation;
      portfolioState?: PortfolioStoredState | null;
      latestChanges?: readonly string[] | null;
      widgetSetKey?: AcceleratorWidgetSetKey | null;
      productConfig?: Pick<
        ResolvedAcceleratorTenantProductConfig,
        | "documentsFilterCapabilityPresetKey"
        | "documentsFilterSystem"
        | "presetKey"
        | "resolvedWidgetSet"
        | "widgetSetKey"
        | "workspaceStructureKey"
      > | null;
    }
  | {
      viewModel: BfnPortfolioViewModel;
      latestChanges?: readonly string[] | null;
      widgetSetKey?: AcceleratorWidgetSetKey | null;
    }
) : PortfolioRenderModel<BfnPortfolioWidgetRenderEntry> {
  const widgetSet = "productConfig" in args
    ? args.productConfig?.resolvedWidgetSet ?? args.widgetSetKey ?? "accelerator_portfolio_editorial_v1"
    : args.widgetSetKey ?? "accelerator_portfolio_editorial_v1";
  const model = "viewModel" in args
    ? buildBfnModelFromLegacyViewModel(args)
    : buildBfnModelFromAcceleratorState(args);

  return applyAcceleratorWidgetSetToModel(model, widgetSet);
}

export function buildBfnPortfolioRenderModel(args:
  | {
      dataPack: AcceleratorDataPack;
      presentation: AcceleratorPresentation;
      portfolioState?: PortfolioStoredState | null;
      latestChanges?: readonly string[] | null;
      productConfig?: Pick<
        ResolvedAcceleratorTenantProductConfig,
        | "documentsFilterCapabilityPresetKey"
        | "documentsFilterSystem"
        | "presetKey"
        | "resolvedWidgetSet"
        | "widgetSetKey"
        | "workspaceStructureKey"
      > | null;
    }
  | {
      viewModel: BfnPortfolioViewModel;
      latestChanges?: readonly string[] | null;
    }
) : PortfolioRenderModel<BfnPortfolioWidgetRenderEntry> {
  return buildAcceleratorPortfolioRenderModel({
    ...args,
    widgetSetKey: "accelerator_portfolio_editorial_v1",
  });
}

export function isBfnPortfolioWidgetId(value: string): value is BfnPortfolioWidgetRenderEntry["id"] {
  return value === "founder_identity"
    || value === "metric_strip"
    || value === "founder_snapshot"
    || value === "venture_summary"
    || value === "program_goals"
    || value === "open_to"
    || value === "latest_activity"
    || value === "contact"
    || value === "venture_website"
    || value === "documents"
    || value === "intro_video";
}

export function isPhaseOneWidgetId(value: string): value is PhaseOneWidgetId {
  return value === "founder_snapshot" || value === "venture_summary" || value === "open_to";
}
