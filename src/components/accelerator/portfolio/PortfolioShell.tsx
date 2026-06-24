import type { ReactNode } from "react";
import type {
  BfnPortfolioWidgetRenderEntry,
  PortfolioRenderModel,
  PortfolioSurface,
} from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { WidgetSurfaceRenderer } from "./WidgetSurfaceRenderer";

const SLOT_ORDER = [
  "hero",
  "metrics",
  "main_left",
  "main_right",
  "network",
  "footer",
] as const;

function sortWidgets(widgets: readonly BfnPortfolioWidgetRenderEntry[]) {
  return [...widgets].sort((left, right) => left.order - right.order || left.id.localeCompare(right.id));
}

export function PortfolioShell({
  model,
  surfaceByWidget,
  embedded,
  controllerContext,
  renderWidgetActions,
}: {
  model: PortfolioRenderModel<BfnPortfolioWidgetRenderEntry>;
  surfaceByWidget?: Partial<Record<BfnPortfolioWidgetRenderEntry["id"], PortfolioSurface>>;
  embedded?: boolean;
  controllerContext?: PortalControllerContext | null;
  renderWidgetActions?: (args: {
    widget: BfnPortfolioWidgetRenderEntry;
    surface: PortfolioSurface;
  }) => ReactNode;
}) {
  const widgetsBySlot = model.widgets.reduce<Record<string, BfnPortfolioWidgetRenderEntry[]>>((accumulator, widget) => {
    accumulator[widget.slot] = [...(accumulator[widget.slot] ?? []), widget];
    return accumulator;
  }, {});

  const content = (
    <section className="grid gap-4">
      {SLOT_ORDER.includes("hero") && widgetsBySlot.hero ? sortWidgets(widgetsBySlot.hero).map((widget) => {
        const surface = surfaceByWidget?.[widget.id] ?? "default";
        return (
          <WidgetSurfaceRenderer
            key={widget.id}
            widget={widget}
            surface={surface}
            controllerContext={controllerContext}
            actions={renderWidgetActions?.({ widget, surface })}
          />
        );
      }) : null}

      {SLOT_ORDER.includes("metrics") && widgetsBySlot.metrics ? sortWidgets(widgetsBySlot.metrics).map((widget) => {
        const surface = surfaceByWidget?.[widget.id] ?? "default";
        return (
          <WidgetSurfaceRenderer
            key={widget.id}
            widget={widget}
            surface={surface}
            controllerContext={controllerContext}
            actions={renderWidgetActions?.({ widget, surface })}
          />
        );
      }) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid gap-4">
          {widgetsBySlot.main_left ? sortWidgets(widgetsBySlot.main_left).map((widget) => {
            const surface = surfaceByWidget?.[widget.id] ?? "default";
            return (
              <WidgetSurfaceRenderer
                key={widget.id}
                widget={widget}
                surface={surface}
                controllerContext={controllerContext}
                actions={renderWidgetActions?.({ widget, surface })}
              />
            );
          }) : null}
        </div>

        <div className="grid gap-4">
          {widgetsBySlot.main_right ? sortWidgets(widgetsBySlot.main_right).map((widget) => {
            const surface = surfaceByWidget?.[widget.id] ?? "default";
            return (
              <WidgetSurfaceRenderer
                key={widget.id}
                widget={widget}
                surface={surface}
                controllerContext={controllerContext}
                actions={renderWidgetActions?.({ widget, surface })}
              />
            );
          }) : null}
        </div>
      </div>

      {widgetsBySlot.network ? sortWidgets(widgetsBySlot.network).map((widget) => {
        const surface = surfaceByWidget?.[widget.id] ?? "default";
        return (
          <WidgetSurfaceRenderer
            key={widget.id}
            widget={widget}
            surface={surface}
            controllerContext={controllerContext}
            actions={renderWidgetActions?.({ widget, surface })}
          />
        );
      }) : null}

      {widgetsBySlot.footer ? sortWidgets(widgetsBySlot.footer).map((widget) => {
        const surface = surfaceByWidget?.[widget.id] ?? "default";
        return (
          <WidgetSurfaceRenderer
            key={widget.id}
            widget={widget}
            surface={surface}
            controllerContext={controllerContext}
            actions={renderWidgetActions?.({ widget, surface })}
          />
        );
      }) : null}
    </section>
  );

  if (embedded) {
    return content;
  }

  return (
    <main className="min-h-screen bg-white text-[#171b22]">
      <div className="mx-auto max-w-[1120px] px-4 py-5 sm:px-6 lg:px-8">
        {content}
      </div>
    </main>
  );
}
