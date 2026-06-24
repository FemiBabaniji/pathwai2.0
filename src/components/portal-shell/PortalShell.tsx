import type { ReactNode } from "react";
import { PortfolioShell as AcceleratorPortfolioShell } from "@/components/accelerator/portfolio/PortfolioShell";
import {
  buildAcceleratorPortfolioRenderModel,
  isBfnPortfolioWidgetId,
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type {
  BfnPortfolioPacketSystemData,
  BfnPortfolioPacketVisibleData,
} from "@/lib/packets/bfn-portfolio";
import type { DataPacket, PacketViewer, WidgetInstance } from "@/lib/packets/types";
import type { WidgetRenderContext } from "@/lib/widgets/resolve-widget-props";
import { WidgetRenderer } from "./WidgetRenderer";

function sortByOrder(widgets: WidgetInstance[]) {
  return [...widgets].sort((left, right) => left.orderIndex - right.orderIndex);
}

function renderRegion(args: {
  packet: DataPacket;
  viewer: PacketViewer;
  widgets: WidgetInstance[];
  context?: WidgetRenderContext;
}) {
  return sortByOrder(args.widgets).map((widget) => (
    <WidgetRenderer
      key={widget.id}
      widget={widget}
      packet={args.packet}
      viewer={args.viewer}
      context={args.context}
    />
  ));
}

function buildBfnModelFromPacket(packet: DataPacket) {
  const internal = packet.data.internal as {
    acceleratorDataPack?: AcceleratorDataPack;
    acceleratorPresentation?: AcceleratorPresentation;
    portfolioState?: PortfolioStoredState | null;
  };
  const system = packet.data.system as Partial<BfnPortfolioPacketSystemData>;
  const visible = packet.data.visible as unknown as BfnPortfolioPacketVisibleData;
  const widgetSetKey = system.productConfig?.widgetSetKey ?? "accelerator_portfolio_editorial_v1";

  if (internal.acceleratorDataPack && internal.acceleratorPresentation) {
    return buildAcceleratorPortfolioRenderModel({
      dataPack: internal.acceleratorDataPack,
      presentation: internal.acceleratorPresentation,
      portfolioState: internal.portfolioState ?? null,
      widgetSetKey,
      productConfig: system.productConfig ?? null,
    });
  }

  return buildAcceleratorPortfolioRenderModel({
    viewModel: {
      founder: visible.founder,
      metrics: visible.metrics,
      snapshot: visible.snapshot,
      venture: visible.venture,
      meta: visible.meta,
      goals: visible.goals,
      openTo: visible.openTo,
      assets: visible.assets,
      contact: visible.contact,
    },
    widgetSetKey,
  });
}

export function PortalShell({
  packet,
  widgets,
  viewer,
  context,
  variant,
  header,
}: {
  packet: DataPacket;
  widgets: WidgetInstance[];
  viewer: PacketViewer;
  context?: WidgetRenderContext;
  variant: "bfn_founder_portfolio" | "accelerator_founder_portfolio";
  header?: ReactNode;
}) {
  const sharedWidgets = widgets.filter((widget) => isBfnPortfolioWidgetId(widget.widgetType));
  const legacyWidgets = widgets.filter((widget) => !isBfnPortfolioWidgetId(widget.widgetType));
  const byRegion = legacyWidgets.reduce<Record<string, WidgetInstance[]>>((accumulator, widget) => {
    accumulator[widget.shellRegion] = [...(accumulator[widget.shellRegion] ?? []), widget];
    return accumulator;
  }, {});
  const model = sharedWidgets.length > 0 ? buildBfnModelFromPacket(packet) : null;

  if (variant === "bfn_founder_portfolio" || variant === "accelerator_founder_portfolio") {
    return (
      <main className="min-h-screen bg-[#f7f9fc] text-[#071b49]">
        {header}

        <div className="mx-auto max-w-[1520px] px-6 py-7">
          <section className="grid gap-4">
            {renderRegion({
              packet,
              viewer,
              widgets: byRegion.utility ?? [],
              context,
            })}

            {renderRegion({
              packet,
              viewer,
              widgets: byRegion.hero ?? [],
              context,
            })}

            {renderRegion({
              packet,
              viewer,
              widgets: byRegion.metrics ?? [],
              context,
            })}

            {model ? (
              <AcceleratorPortfolioShell
                model={model}
                controllerContext={context?.controllerContext ?? null}
                embedded
              />
            ) : null}

            {(byRegion.main_left?.length ?? 0) > 0 || (byRegion.main_right?.length ?? 0) > 0 ? (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[0.92fr_1fr]">
                <div className="grid gap-4">
                  {renderRegion({
                    packet,
                    viewer,
                    widgets: byRegion.main_left ?? [],
                    context,
                  })}
                </div>

                <div className="grid gap-4">
                  {renderRegion({
                    packet,
                    viewer,
                    widgets: byRegion.main_right ?? [],
                    context,
                  })}
                </div>
              </div>
            ) : null}

            {(byRegion.network?.length ?? 0) > 0 ? renderRegion({
              packet,
              viewer,
              widgets: byRegion.network ?? [],
              context,
            }) : null}

            {renderRegion({
              packet,
              viewer,
              widgets: byRegion.footer ?? [],
              context,
            })}
          </section>
        </div>
      </main>
    );
  }

  return null;
}
