import {
  BarChart3,
  BriefcaseBusiness,
  Clock3,
  FileText,
  Globe2,
  Handshake,
  Mail,
  Sparkles,
  Target,
  UserRound,
  Video,
  type LucideIcon,
} from "lucide-react";
import {
  getPortfolioWidgetDefinition,
  type BfnPortfolioWidgetRenderEntry,
  type PortfolioSurface,
} from "@/lib/accelerator/portfolio";
import {
  getPortfolioWidgetRegistration,
  hasPortfolioWidgetWorkspace,
} from "../widgets";

export const BFN_WIDGET_GALLERY_PATH = "/bfn-uoft/widget-library";
export type BfnWidgetGallerySurface = PortfolioSurface | "workspace";

export type WidgetAccent = {
  icon: LucideIcon;
  background: string;
  color: string;
};

export function readSurfaceLabel(surface: BfnWidgetGallerySurface) {
  if (surface === "workspace") return "Workspace";
  if (surface === "dropdown") return "Dropdown";
  if (surface === "drilldown") return "Drilldown";
  return "Default";
}

export function readSlotLabel(slot: BfnPortfolioWidgetRenderEntry["slot"]) {
  if (slot === "main_left") return "Main left";
  if (slot === "main_right") return "Main right";
  return slot.charAt(0).toUpperCase() + slot.slice(1);
}

export function buildGalleryHref(args: {
  q?: string;
  surface: BfnWidgetGallerySurface;
  widget?: string | null;
}) {
  const searchParams = new URLSearchParams();
  searchParams.set("surface", args.surface);
  if (args.q) {
    searchParams.set("q", args.q);
  }
  if (args.widget) {
    searchParams.set("widget", args.widget);
  }
  const query = searchParams.toString();
  return query.length > 0 ? `${BFN_WIDGET_GALLERY_PATH}?${query}` : BFN_WIDGET_GALLERY_PATH;
}

export function previewWidthClass(widgetId: BfnPortfolioWidgetRenderEntry["id"]) {
  if (widgetId === "founder_identity" || widgetId === "metric_strip") {
    return "max-w-[1100px]";
  }
  if (widgetId === "contact" || widgetId === "open_to") {
    return "max-w-[880px]";
  }
  return "max-w-[980px]";
}

export function resolvePreviewSurface(
  widget: BfnPortfolioWidgetRenderEntry,
  surface: BfnWidgetGallerySurface,
) {
  if (surface === "workspace" && !hasPortfolioWidgetWorkspace(widget.id)) {
    return "default" as const;
  }

  return surface;
}

export function readPreviewPurpose(
  widget: BfnPortfolioWidgetRenderEntry,
  surface: BfnWidgetGallerySurface,
) {
  if (surface === "workspace") {
    return "customer page";
  }

  return getPortfolioWidgetDefinition(widget.id).surfaces[surface].purpose;
}

export function readPreviewSurfaces(widget: BfnPortfolioWidgetRenderEntry) {
  const surfaces: BfnWidgetGallerySurface[] = ["default"];
  if (hasPortfolioWidgetWorkspace(widget.id)) {
    surfaces.push("workspace");
  }
  surfaces.push("dropdown", "drilldown");
  return surfaces;
}

export function widgetAccent(widgetId: BfnPortfolioWidgetRenderEntry["id"]): WidgetAccent {
  if (widgetId === "founder_identity") {
    return {
      icon: UserRound,
      background: "#edf1fb",
      color: "#3f4f86",
    };
  }
  if (widgetId === "metric_strip") {
    return {
      icon: BarChart3,
      background: "#edf6fb",
      color: "#3d7492",
    };
  }
  if (widgetId === "founder_snapshot") {
    return {
      icon: Sparkles,
      background: "#f2ecfb",
      color: "#7f61b9",
    };
  }
  if (widgetId === "venture_summary") {
    return {
      icon: BriefcaseBusiness,
      background: "#f1edf9",
      color: "#7050aa",
    };
  }
  if (widgetId === "program_goals") {
    return {
      icon: Target,
      background: "#f8f0de",
      color: "#a67f2e",
    };
  }
  if (widgetId === "open_to") {
    return {
      icon: Handshake,
      background: "#edf5f0",
      color: "#2d7a54",
    };
  }
  if (widgetId === "latest_activity") {
    return {
      icon: Clock3,
      background: "#eef0f8",
      color: "#6067a3",
    };
  }
  if (widgetId === "venture_website") {
    return {
      icon: Globe2,
      background: "#edf6fb",
      color: "#366d8c",
    };
  }
  if (widgetId === "documents") {
    return {
      icon: FileText,
      background: "#f2ecfb",
      color: "#7050aa",
    };
  }
  if (widgetId === "intro_video") {
    return {
      icon: Video,
      background: "#f9efe8",
      color: "#b56740",
    };
  }
  return {
    icon: Mail,
    background: "#edf6fb",
    color: "#3d7492",
  };
}

export function filterGalleryWidgets(
  widgets: readonly BfnPortfolioWidgetRenderEntry[],
  query: string,
) {
  const normalizedQuery = query.trim().toLowerCase();
  if (normalizedQuery.length === 0) {
    return [...widgets];
  }

  return widgets.filter((widget) => {
    const definition = getPortfolioWidgetDefinition(widget.id);
    const workspaceMeta = hasPortfolioWidgetWorkspace(widget.id)
      ? getPortfolioWidgetRegistration(widget.id).workspaceMeta
      : null;
    const haystack = [
      widget.id,
      widget.slot,
      definition.domain,
      definition.notes,
      definition.surfaces.default.title,
      definition.surfaces.dropdown.title,
      definition.surfaces.drilldown.title,
      workspaceMeta ? `${workspaceMeta.label ?? ""} ${workspaceMeta.summary ?? ""} workspace` : "",
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function buildBfnWidgetGalleryState(args: {
  model: { widgets: readonly BfnPortfolioWidgetRenderEntry[] };
  query: string;
  surface: BfnWidgetGallerySurface;
  widgetId: string | null;
}) {
  const sortedWidgets = [...args.model.widgets].sort(
    (left, right) => left.order - right.order || left.id.localeCompare(right.id),
  );
  const filteredWidgets = filterGalleryWidgets(sortedWidgets, args.query);
  const selectedWidget = args.widgetId
    ? sortedWidgets.find((widget) => widget.id === args.widgetId) ?? null
    : null;
  const selectedPreviewSurface = selectedWidget
    ? resolvePreviewSurface(selectedWidget, args.surface)
    : null;

  return {
    sortedWidgets,
    filteredWidgets,
    selectedWidget,
    selectedPreviewSurface,
    showPageIntro: !selectedWidget || selectedPreviewSurface !== "workspace",
  };
}
