import Link from "next/link";
import type { CSSProperties } from "react";
import {
  BarChart3,
  BriefcaseBusiness,
  ChevronLeft,
  Clock3,
  ExternalLink,
  FileText,
  Globe2,
  Handshake,
  ImageIcon,
  Library,
  Link2,
  Mail,
  Search,
  Sparkles,
  Target,
  Type,
  UserRound,
  Video,
} from "lucide-react";
import {
  BFN_SAMPLE_PORTAL_PATH,
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import {
  buildBfnPortfolioRenderModel,
  getPortfolioWidgetDefinition,
  type BfnPortfolioWidgetRenderEntry,
  type PortfolioSurface,
} from "@/lib/accelerator/portfolio";
import {
  getPortfolioWidgetRegistration,
  hasPortfolioWidgetWorkspace,
  renderPortfolioWidgetWorkspace,
} from "./widgets";
import { WidgetSurfaceRenderer } from "./WidgetSurfaceRenderer";

export const BFN_WIDGET_GALLERY_PATH = "/bfn-uoft/widget-library";
export type BfnWidgetGallerySurface = PortfolioSurface | "workspace";

const TOKENS = {
  "--color-eggshell": "#ffffff",
  "--color-powder": "#f4f4f1",
  "--color-chalk": "#e7e4dc",
  "--color-fog": "#b4b6c0",
  "--color-gravel": "#6f7485",
  "--color-slate": "#9ca1b1",
  "--color-obsidian": "#1f2533",
  "--color-ink": "#1f2937",
  "--color-navy-soft": "#edf1fb",
  "--color-navy": "#3f4f86",
  "--color-sage-soft": "#edf5f0",
  "--color-sage": "#2d7a54",
  "--color-amber-soft": "#f8f0de",
  "--color-amber": "#b68c2e",
  "--font-display": 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  "--font-sans": 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
} as CSSProperties;

const LABEL_STYLE: CSSProperties = {
  color: "var(--color-gravel)",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.14em",
  textTransform: "uppercase",
};

const TITLE_STYLE: CSSProperties = {
  color: "var(--color-obsidian)",
  fontFamily: "var(--font-display)",
  fontSize: "clamp(2.1rem, 4vw, 3rem)",
  fontWeight: 600,
  letterSpacing: "-0.05em",
  lineHeight: 0.98,
};

const SUMMARY_STYLE: CSSProperties = {
  color: "var(--color-gravel)",
  fontSize: 14,
  lineHeight: 1.9,
};

const PANEL_STYLE: CSSProperties = {
  border: "1px solid var(--color-chalk)",
  background: "#ffffff",
  boxShadow: "0 18px 48px rgba(31,37,51,0.05)",
};

const ACTION_BUTTON_STYLE: CSSProperties = {
  border: "1px solid var(--color-chalk)",
  background: "#ffffff",
  color: "var(--color-ink)",
};

const SOFT_PILL_STYLE: CSSProperties = {
  background: "var(--color-powder)",
  color: "var(--color-gravel)",
};

const BASIC_BLOCKS = [
  { label: "Text", icon: Type },
  { label: "PDF", icon: FileText },
  { label: "Video", icon: Video },
  { label: "Link", icon: Link2 },
  { label: "Image", icon: ImageIcon },
] as const;

function readSurfaceLabel(surface: BfnWidgetGallerySurface) {
  if (surface === "workspace") return "Workspace";
  if (surface === "dropdown") return "Dropdown";
  if (surface === "drilldown") return "Drilldown";
  return "Default";
}

function readSlotLabel(slot: BfnPortfolioWidgetRenderEntry["slot"]) {
  if (slot === "main_left") return "Main left";
  if (slot === "main_right") return "Main right";
  return slot.charAt(0).toUpperCase() + slot.slice(1);
}

function buildGalleryHref(args: {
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

function previewWidthClass(widgetId: BfnPortfolioWidgetRenderEntry["id"]) {
  if (widgetId === "founder_identity" || widgetId === "metric_strip") {
    return "max-w-[1100px]";
  }
  if (widgetId === "contact" || widgetId === "open_to") {
    return "max-w-[880px]";
  }
  return "max-w-[980px]";
}

function resolvePreviewSurface(
  widget: BfnPortfolioWidgetRenderEntry,
  surface: BfnWidgetGallerySurface,
) {
  if (surface === "workspace" && !hasPortfolioWidgetWorkspace(widget.id)) {
    return "default" as const;
  }

  return surface;
}

function readPreviewPurpose(
  widget: BfnPortfolioWidgetRenderEntry,
  surface: BfnWidgetGallerySurface,
) {
  if (surface === "workspace") {
    return "customer page";
  }

  return getPortfolioWidgetDefinition(widget.id).surfaces[surface].purpose;
}

function readPreviewSurfaces(widget: BfnPortfolioWidgetRenderEntry) {
  const surfaces: BfnWidgetGallerySurface[] = ["default"];
  if (hasPortfolioWidgetWorkspace(widget.id)) {
    surfaces.push("workspace");
  }
  surfaces.push("dropdown", "drilldown");
  return surfaces;
}

function widgetAccent(widgetId: BfnPortfolioWidgetRenderEntry["id"]) {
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

function WidgetPickerCard({
  filteredWidgets,
  query,
  surface,
}: {
  filteredWidgets: readonly BfnPortfolioWidgetRenderEntry[];
  query: string;
  surface: BfnWidgetGallerySurface;
}) {
  const inlineWorkspaceWidgets = filteredWidgets.filter((widget) => hasPortfolioWidgetWorkspace(widget.id));

  return (
    <article
      className="mx-auto w-full max-w-[620px] rounded-[24px] p-5 sm:p-6"
      style={PANEL_STYLE}
    >
      <form
        action={BFN_WIDGET_GALLERY_PATH}
        method="get"
        className="flex items-center gap-3 rounded-[16px] border bg-white px-4 py-3"
        style={{
          borderColor: "var(--color-chalk)",
        }}
      >
        <input type="hidden" name="surface" value={surface} />
        <input
          name="q"
          defaultValue={query}
          placeholder="Search widgets and integrations..."
          className="w-full border-0 bg-transparent text-[15px] outline-none"
          style={{
            color: "var(--color-gravel)",
          }}
        />
        <button
          type="submit"
          className="grid h-9 w-9 place-items-center rounded-full border bg-[var(--color-powder)] transition"
          style={{
            borderColor: "var(--color-chalk)",
            color: "var(--color-gravel)",
          }}
          aria-label="Search widgets"
        >
          <Search size={17} />
        </button>
      </form>

      <div className="mt-5">
        <div
          style={LABEL_STYLE}
        >
          Basic blocks
        </div>
        <div className="mt-4 grid grid-cols-5 gap-3">
          {BASIC_BLOCKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="grid justify-items-center gap-2 rounded-[18px] px-2 py-3 text-center"
                style={{
                  border: "1px solid var(--color-chalk)",
                  background: "var(--color-powder)",
                }}
              >
                <div
                  className="grid h-11 w-11 place-items-center rounded-full"
                  style={{
                    background: "#ffffff",
                    color: "var(--color-gravel)",
                  }}
                >
                  <Icon size={18} />
                </div>
                <div
                  className="text-[12px] font-medium"
                  style={{ color: "var(--color-ink)" }}
                >
                  {item.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6">
        <div
          style={LABEL_STYLE}
        >
          Recommended
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr]">
          <div
            className="rounded-[18px] p-4"
            style={{
              border: "1px solid var(--color-chalk)",
              background: "var(--color-powder)",
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="h-12 w-6 rounded-full"
                style={{
                  background: "#ffffff",
                  border: "1px solid var(--color-chalk)",
                }}
              />
              <div
                className="text-[14px] font-semibold"
                style={{ color: "var(--color-ink)" }}
              >
                Templates
              </div>
            </div>
          </div>

          <div
            className="rounded-[18px] p-4"
            style={{
              border: "1px solid var(--color-chalk)",
              background: "var(--color-powder)",
            }}
          >
            <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3">
              <div
                className="grid h-12 w-12 place-items-center rounded-[14px]"
                style={{
                  border: "1px solid var(--color-chalk)",
                  background: "#ffffff",
                  color: "var(--color-gravel)",
                }}
              >
                <Search size={16} />
              </div>
              <div
                className="text-[14px] font-semibold"
                style={{ color: "var(--color-ink)" }}
              >
                Library
              </div>
            </div>
          </div>
        </div>

        <div
          className="mt-3 rounded-[18px] p-3"
          style={{
            border: "1px solid var(--color-chalk)",
            background: "var(--color-powder)",
          }}
        >
          <div className="grid grid-cols-[68px_minmax(0,1fr)_92px] items-center gap-3">
            <div className="grid gap-2">
              <div className="h-4 rounded-full" style={{ background: "#ffffff" }} />
              <div className="h-8 rounded-full" style={{ background: "#ffffff" }} />
            </div>
            <div
              className="flex items-center justify-center gap-2 rounded-[14px] px-4 py-4 text-[15px] font-semibold"
              style={{
                background: "#ffffff",
                color: "var(--color-ink)",
              }}
            >
              <Sparkles size={15} />
              Dock AI
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-10 rounded-[12px]" style={{ background: "#ece8df" }} />
              <div className="h-10 rounded-[12px]" style={{ background: "#ffffff" }} />
              <div className="h-10 rounded-[12px]" style={{ background: "#ffffff" }} />
              <div className="h-10 rounded-[12px]" style={{ background: "#ece8df" }} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6">
        {inlineWorkspaceWidgets.length > 0 ? (
          <div className="mb-6">
            <div style={LABEL_STYLE}>Inline workspaces</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {inlineWorkspaceWidgets.map((widget) => {
                const registration = getPortfolioWidgetRegistration(widget.id);
                const accent = widgetAccent(widget.id);
                const Icon = accent.icon;
                return (
                  <Link
                    key={`workspace-${widget.id}`}
                    href={buildGalleryHref({
                      q: query,
                      surface: "workspace",
                      widget: widget.id,
                    })}
                    className="rounded-[18px] p-4 transition hover:-translate-y-0.5"
                    style={PANEL_STYLE}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className="grid h-10 w-10 place-items-center rounded-[12px]"
                        style={{
                          background: accent.background,
                          color: accent.color,
                        }}
                      >
                        <Icon size={18} />
                      </div>
                      <span className="rounded-full px-2.5 py-1 text-[11px]" style={SOFT_PILL_STYLE}>
                        Workspace
                      </span>
                    </div>
                    <div
                      className="mt-4 text-[15px] font-semibold"
                      style={{ color: "var(--color-obsidian)" }}
                    >
                      {registration.workspaceMeta?.label ?? getPortfolioWidgetDefinition(widget.id).surfaces.default.title}
                    </div>
                    <div
                      className="mt-2 text-[13px] leading-6"
                      style={{ color: "var(--color-gravel)" }}
                    >
                      {registration.workspaceMeta?.summary}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <div style={LABEL_STYLE}>BFN widgets</div>
          <div
            className="rounded-full px-2.5 py-1 text-[11px]"
            style={{ ...SOFT_PILL_STYLE, ...LABEL_STYLE }}
          >
            {filteredWidgets.length}
          </div>
        </div>

        {filteredWidgets.length > 0 ? (
          <div className="mt-4 grid gap-x-4 gap-y-3 sm:grid-cols-3">
            {filteredWidgets.map((widget) => {
              const definition = getPortfolioWidgetDefinition(widget.id);
              const accent = widgetAccent(widget.id);
              const Icon = accent.icon;
              return (
                <Link
                  key={widget.id}
                  href={buildGalleryHref({
                    q: query,
                    surface: surface === "workspace" && !hasPortfolioWidgetWorkspace(widget.id)
                      ? "default"
                      : surface,
                    widget: widget.id,
                  })}
                  className="grid grid-cols-[24px_minmax(0,1fr)] items-center gap-3 rounded-[14px] px-2.5 py-2 transition hover:bg-[var(--color-powder)]"
                  style={{
                    background: "transparent",
                  }}
                >
                  <div
                    className="grid h-6 w-6 place-items-center rounded-[8px]"
                    style={{
                      background: accent.background,
                      color: accent.color,
                    }}
                  >
                    <Icon size={13} />
                  </div>
                  <div
                    className="min-w-0 text-[14px] font-medium"
                    style={{ color: "var(--color-ink)" }}
                  >
                    {definition.surfaces.default.title}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div
            className="mt-4 rounded-[18px] border border-dashed px-4 py-5 text-sm"
            style={{
              borderColor: "var(--color-chalk)",
              background: "var(--color-powder)",
              color: "var(--color-gravel)",
            }}
          >
            No widgets match &quot;{query}&quot;.
          </div>
        )}
      </div>
    </article>
  );
}

function WidgetPreviewStage({
  query,
  selectedWidget,
  surface,
  model,
  dataPack,
  presentation,
}: {
  query: string;
  selectedWidget: BfnPortfolioWidgetRenderEntry;
  surface: BfnWidgetGallerySurface;
  model: ReturnType<typeof buildBfnPortfolioRenderModel>;
  dataPack: ReturnType<typeof buildBfnSamplePortalDataPack>;
  presentation: ReturnType<typeof buildBfnSamplePortalPresentation>;
}) {
  const definition = getPortfolioWidgetDefinition(selectedWidget.id);
  const previewSurface = resolvePreviewSurface(selectedWidget, surface);
  const previewSurfaces = readPreviewSurfaces(selectedWidget);
  const isWorkspaceSurface = previewSurface === "workspace";

  if (isWorkspaceSurface) {
    return (
      <div className="mx-auto w-full max-w-[1520px]">
        {renderPortfolioWidgetWorkspace({
          widget: selectedWidget,
          model,
          dataPack,
          presentation,
        })}
      </div>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-[1320px] flex-col gap-8">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-[760px]">
          <Link
            href={buildGalleryHref({ q: query, surface: previewSurface, widget: null })}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[14px] px-4 text-[14px] font-medium transition"
            style={ACTION_BUTTON_STYLE}
          >
            <ChevronLeft size={15} />
            Back to widget library
          </Link>
          <div className="mt-5" style={LABEL_STYLE}>
            Selected widget
          </div>
          <h1 className="mt-2" style={TITLE_STYLE}>
            {definition.surfaces.default.title}
          </h1>
          <p className="mt-3 max-w-[64ch]" style={SUMMARY_STYLE}>
            {definition.notes}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 xl:justify-end">
          {previewSurfaces.map((surfaceOption) => {
            const isActive = surfaceOption === previewSurface;
            return (
              <Link
                key={surfaceOption}
                href={buildGalleryHref({
                  q: query,
                  surface: surfaceOption,
                  widget: selectedWidget.id,
                })}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full px-4 text-[13px] font-medium transition"
                style={{
                  background: isActive ? "var(--color-obsidian)" : "var(--color-powder)",
                  color: isActive ? "#ffffff" : "var(--color-ink)",
                }}
              >
                {readSurfaceLabel(surfaceOption)}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="rounded-full px-3 py-1.5 text-[12px]" style={SOFT_PILL_STYLE}>
          {readSlotLabel(selectedWidget.slot)}
        </span>
        <span className="rounded-full px-3 py-1.5 text-[12px]" style={SOFT_PILL_STYLE}>
          {readPreviewPurpose(selectedWidget, previewSurface)}
        </span>
        <span className="rounded-full px-3 py-1.5 text-[12px]" style={SOFT_PILL_STYLE}>
          Surface: {readSurfaceLabel(previewSurface)}
        </span>
      </div>

      <div
        className="rounded-[24px] border bg-white p-5 sm:p-6"
        style={{
          borderColor: "var(--color-chalk)",
          boxShadow: "0 18px 48px rgba(31,37,51,0.05)",
        }}
      >
        <div
          className="grid min-h-[620px] place-items-center rounded-[20px] border px-3 py-8 sm:px-6"
          style={{
            borderColor: "var(--color-chalk)",
            background: "#ffffff",
          }}
        >
          <div className={`w-full ${previewWidthClass(selectedWidget.id)}`}>
            <WidgetSurfaceRenderer
              widget={selectedWidget}
              surface={previewSurface}
              isPreviewSurface
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function BfnWidgetGallery({
  query,
  surface,
  widgetId,
}: {
  query: string;
  surface: BfnWidgetGallerySurface;
  widgetId: string | null;
}) {
  const template = buildBfnSamplePortalTemplate();
  const dataPack = buildBfnSamplePortalDataPack();
  const presentation = buildBfnSamplePortalPresentation(template, dataPack);
  const model = buildBfnPortfolioRenderModel({
    dataPack,
    presentation,
  });

  const sortedWidgets = [...model.widgets].sort(
    (left, right) => left.order - right.order || left.id.localeCompare(right.id),
  );
  const normalizedQuery = query.trim().toLowerCase();
  const filteredWidgets = normalizedQuery.length > 0
    ? sortedWidgets.filter((widget) => {
        const definition = getPortfolioWidgetDefinition(widget.id);
        const haystack = [
          widget.id,
          widget.slot,
          definition.domain,
          definition.notes,
          definition.surfaces.default.title,
          definition.surfaces.dropdown.title,
          definition.surfaces.drilldown.title,
          hasPortfolioWidgetWorkspace(widget.id)
            ? `${getPortfolioWidgetRegistration(widget.id).workspaceMeta?.label ?? ""} ${getPortfolioWidgetRegistration(widget.id).workspaceMeta?.summary ?? ""} workspace`
            : "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : sortedWidgets;
  const selectedWidget = widgetId
    ? sortedWidgets.find((widget) => widget.id === widgetId) ?? null
    : null;
  const selectedPreviewSurface = selectedWidget
    ? resolvePreviewSurface(selectedWidget, surface)
    : null;
  const showPageIntro = !selectedWidget || selectedPreviewSurface !== "workspace";

  return (
    <div style={TOKENS}>
      <main
        className="min-h-full"
        style={{
          background: "var(--color-eggshell)",
          color: "var(--color-ink)",
          fontFamily: "var(--font-sans)",
        }}
      >
        <div className={showPageIntro
          ? "mx-auto flex w-full max-w-[1360px] flex-col px-6 pb-10 pt-10 sm:px-8 lg:px-12 lg:pb-12 lg:pt-12"
          : "mx-auto flex w-full max-w-[1520px] flex-col px-5 pb-8 pt-6 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8"}
        >
          {showPageIntro ? (
            <section className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-[760px]">
                <div
                  className="inline-flex w-fit items-center gap-2 rounded-full px-4 py-2"
                  style={SOFT_PILL_STYLE}
                >
                  <Library size={14} />
                  <span style={LABEL_STYLE}>Founder portal UI</span>
                </div>
                <div className="mt-5" style={LABEL_STYLE}>
                  BFN incubator
                </div>
                <h1 className="mt-2" style={TITLE_STYLE}>
                  {selectedWidget ? "BFN widget preview" : "BFN widget library"}
                </h1>
                <p className="mt-3 max-w-[62ch]" style={SUMMARY_STYLE}>
                  {selectedWidget
                    ? "Review each founder portal widget on its own centered stage without changing the library interaction pattern."
                    : "Browse the live BFN founder portal widgets from the compact library card, then open any widget on its own centered stage."}
                </p>
              </div>

              <Link
                href={BFN_SAMPLE_PORTAL_PATH}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[14px] px-4 text-[14px] font-medium transition"
                style={ACTION_BUTTON_STYLE}
              >
                Open full sample portal
                <ExternalLink size={16} />
              </Link>
            </section>
          ) : null}

          <div className={showPageIntro ? "mt-8" : ""}>
            {selectedWidget ? (
              <WidgetPreviewStage
                query={query}
                selectedWidget={selectedWidget}
                surface={surface}
                model={model}
                dataPack={dataPack}
                presentation={presentation}
              />
            ) : (
              <WidgetPickerCard
                filteredWidgets={filteredWidgets}
                query={query}
                surface={surface}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
