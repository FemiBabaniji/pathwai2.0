import type { PortalControllerContext } from "@/lib/controller/types";
import type { DataPacket, PacketViewer, WidgetInstance } from "@/lib/packets/types";
import type { BfnPortfolioPacketVisibleData } from "@/lib/packets/bfn-portfolio";

export type WidgetRenderContext = {
  headingFont?: string;
  controllerContext?: PortalControllerContext | null;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asVisibleData(packet: DataPacket) {
  return packet.data.visible as unknown as BfnPortfolioPacketVisibleData;
}

export function resolveWidgetProps(args: {
  widget: WidgetInstance;
  packet: DataPacket;
  viewer: PacketViewer;
  context?: WidgetRenderContext;
}) {
  const { widget, packet, viewer, context } = args;

  if (widget.visibility === "operator_only" && viewer.role === "client") {
    return null;
  }

  if (viewer.role === "client") {
    if (isObject(packet.data.internal) && widget.binding.paths.some((path) => path.startsWith("internal."))) {
      return null;
    }
    if (isObject(packet.data.system) && widget.binding.paths.some((path) => path.startsWith("system."))) {
      const allowedSystemPaths = new Set(["system.readinessScore", "system.readinessLabel"]);
      const hasDisallowedSystemPath = widget.binding.paths.some((path) => path.startsWith("system.") && !allowedSystemPaths.has(path));
      if (hasDisallowedSystemPath) {
        return null;
      }
    }
  }

  const visible = asVisibleData(packet);
  switch (widget.widgetType) {
    case "bfn_top_utility":
      return {
        backLabel: visible.utility.backLabel,
        backHref: visible.utility.backHref,
        founderName: visible.founder.name,
        startupName: visible.venture.name,
        controllerContext: context?.controllerContext ?? null,
      };
    case "founder_identity":
      return {
        founder: visible.founder,
        contact: visible.contact,
        headingFont: context?.headingFont,
        directoryHref: visible.utility.backHref,
        controllerContext: context?.controllerContext ?? null,
      };
    case "metric_strip":
      return {
        metrics: visible.metrics,
        headingFont: context?.headingFont,
      };
    case "founder_snapshot":
      return {
        snapshot: visible.snapshot,
        headingFont: context?.headingFont,
      };
    case "venture_summary":
      return {
        venture: visible.venture,
        headingFont: context?.headingFont,
      };
    case "program_goals":
      return {
        goals: visible.goals,
        headingFont: context?.headingFont,
      };
    case "open_to":
      return {
        items: visible.openTo,
        headingFont: context?.headingFont,
      };
    case "contact":
      return {
        items: visible.contact,
        controllerContext: context?.controllerContext ?? null,
      };
    default:
      return null;
  }
}
