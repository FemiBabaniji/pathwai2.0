import Link from "next/link";
import {
  BarChart3,
  BriefcaseBusiness,
  Clock3,
  ExternalLink,
  FileText,
  Handshake,
  ImageIcon,
  LayoutTemplate,
  Library,
  Mail,
  PanelsTopLeft,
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
import { BfnStartupPortfolioShell } from "@/components/accelerator/shell/BfnStartupPortfolioShell";
import { BfnEditableDemoComposition } from "./BfnEditableDemoComposition";
import { WidgetSurfaceRenderer } from "./WidgetSurfaceRenderer";

export type BfnWidgetShowcaseTab = "composition" | "library";
export const BFN_WIDGET_SHOWCASE_PATH = "/widget-library-demo";

const BASIC_BLOCKS = [
  { label: "Text", icon: Type },
  { label: "PDF", icon: FileText },
  { label: "Video", icon: Video },
  { label: "Link", icon: ExternalLink },
  { label: "Image", icon: ImageIcon },
] as const;

function readTabLabel(tab: BfnWidgetShowcaseTab) {
  return tab === "composition" ? "Composition" : "Widget library";
}

function readSurfaceLabel(surface: PortfolioSurface) {
  if (surface === "dropdown") return "Dropdown";
  if (surface === "drilldown") return "Drilldown";
  return "Default";
}

function buildShowcaseHref(args: {
  q?: string;
  surface: PortfolioSurface;
  tab: BfnWidgetShowcaseTab;
  widget?: string | null;
}) {
  const searchParams = new URLSearchParams();
  searchParams.set("tab", args.tab);
  if (args.tab === "library") {
    searchParams.set("surface", args.surface);
    if (args.q) {
      searchParams.set("q", args.q);
    }
    if (args.widget) {
      searchParams.set("widget", args.widget);
    }
  }
  return `${BFN_WIDGET_SHOWCASE_PATH}?${searchParams.toString()}`;
}

function slotLabel(slot: BfnPortfolioWidgetRenderEntry["slot"]) {
  return slot.replace(/_/g, " ");
}

function borderClass(isActive: boolean) {
  return isActive
    ? "border-[#0f2c69] bg-[#0f2c69] text-white shadow-[0_18px_44px_rgba(15,44,105,0.22)]"
    : "border-white/70 bg-white/70 text-[#173056] hover:border-[#c6d7ee] hover:bg-white";
}

function widgetAccent(widgetId: BfnPortfolioWidgetRenderEntry["id"]) {
  if (widgetId === "founder_identity") {
    return {
      icon: UserRound,
      background: "bg-[#e9efff]",
      text: "text-[#3156d3]",
    };
  }
  if (widgetId === "metric_strip") {
    return {
      icon: BarChart3,
      background: "bg-[#eef8ff]",
      text: "text-[#2d77b8]",
    };
  }
  if (widgetId === "founder_snapshot") {
    return {
      icon: Sparkles,
      background: "bg-[#f7ebff]",
      text: "text-[#b05ce1]",
    };
  }
  if (widgetId === "venture_summary") {
    return {
      icon: BriefcaseBusiness,
      background: "bg-[#efeaff]",
      text: "text-[#6d4ce6]",
    };
  }
  if (widgetId === "program_goals") {
    return {
      icon: Target,
      background: "bg-[#fff4df]",
      text: "text-[#c58a1e]",
    };
  }
  if (widgetId === "open_to") {
    return {
      icon: Handshake,
      background: "bg-[#ebfff1]",
      text: "text-[#26a75f]",
    };
  }
  if (widgetId === "latest_activity") {
    return {
      icon: Clock3,
      background: "bg-[#edefff]",
      text: "text-[#6c72c9]",
    };
  }
  return {
    icon: Mail,
    background: "bg-[#edf8ff]",
    text: "text-[#2c7ea8]",
  };
}

function WidgetLibraryCard({
  widget,
  surface,
}: {
  widget: BfnPortfolioWidgetRenderEntry;
  surface: PortfolioSurface;
}) {
  const definition = getPortfolioWidgetDefinition(widget.id);
  const surfaceMeta = definition.surfaces[surface];

  return (
    <article className="rounded-[28px] border border-white/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.9)_0%,rgba(247,250,255,0.82)_100%)] p-5 shadow-[0_22px_60px_rgba(15,23,42,0.08)] backdrop-blur">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-[52ch]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a7894]">
            {widget.id}
          </div>
          <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-[#10284d]">
            {definition.surfaces.default.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#55657f]">
            {definition.notes}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-[#eef4fb] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173f8a]">
            {slotLabel(widget.slot)}
          </span>
          <span className="rounded-full bg-[#edf7f7] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0b6b77]">
            {surfaceMeta.purpose}
          </span>
          <span className="rounded-full bg-[#f2f4f8] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5a667c]">
            order {widget.order}
          </span>
        </div>
      </div>

      <WidgetSurfaceRenderer widget={widget} surface={surface} />
    </article>
  );
}

function WidgetLibraryPanel({
  filteredWidgets,
  query,
  selectedWidgetId,
  surface,
}: {
  filteredWidgets: readonly BfnPortfolioWidgetRenderEntry[];
  query: string;
  selectedWidgetId: string | null;
  surface: PortfolioSurface;
}) {
  return (
    <article className="mx-auto w-full max-w-[700px] rounded-[28px] border border-[#d9dfee] bg-white p-6 shadow-[0_22px_54px_rgba(15,23,42,0.08)]">
      <form
        action={BFN_WIDGET_SHOWCASE_PATH}
        method="get"
        className="flex items-center gap-3 rounded-[14px] border border-[#dce3ef] bg-[#fbfcff] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
      >
        <input type="hidden" name="tab" value="library" />
        <input type="hidden" name="surface" value={surface} />
        {selectedWidgetId ? <input type="hidden" name="widget" value={selectedWidgetId} /> : null}
        <input
          name="q"
          defaultValue={query}
          placeholder="Search widgets and integrations..."
          className="w-full border-0 bg-transparent text-[15px] text-[#44526c] outline-none placeholder:text-[#9aa8bf]"
        />
        <button
          type="submit"
          className="grid h-9 w-9 place-items-center rounded-full border border-[#e2e8f4] bg-white text-[#65748d] transition hover:border-[#c7d4e7] hover:text-[#10284d]"
          aria-label="Search widgets"
        >
          <Search size={17} />
        </button>
      </form>

      <div className="mt-6">
        <div className="text-[13px] font-semibold text-[#4c5566]">Basic blocks</div>
        <div className="mt-4 grid grid-cols-5 gap-3">
          {BASIC_BLOCKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="grid justify-items-center gap-2 rounded-[16px] px-2 py-2 text-center"
              >
                <div className="grid h-11 w-11 place-items-center rounded-full bg-[#f7f9fc] text-[#5c697d]">
                  <Icon size={18} />
                </div>
                <div className="text-[12px] font-medium text-[#313946]">{item.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6">
        <div className="text-[13px] font-semibold text-[#4c5566]">Recommended</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr]">
          <div className="rounded-[18px] border border-[#efe5f6] bg-[linear-gradient(135deg,#faf2ff_0%,#f4efff_100%)] p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-6 rounded-full bg-[linear-gradient(180deg,#edf2ff_0%,#ffffff_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.72)]" />
              <div className="text-[14px] font-semibold text-[#2e3441]">Templates</div>
            </div>
          </div>

          <div className="rounded-[18px] border border-[#dff0e7] bg-[linear-gradient(135deg,#f2fff9_0%,#eefaf2_100%)] p-4">
            <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-[14px] border border-[#e0efe8] bg-white text-[#9bb2a7]">
                <Search size={16} />
              </div>
              <div className="text-[14px] font-semibold text-[#2e3441]">Library</div>
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-[18px] border border-[#dfe3f3] bg-[linear-gradient(90deg,#effcff_0%,#edfef9_58%,#efeefe_100%)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.78)]">
          <div className="grid grid-cols-[68px_minmax(0,1fr)_92px] items-center gap-3">
            <div className="grid gap-2">
              <div className="h-4 rounded-full bg-white/75" />
              <div className="h-8 rounded-full bg-white/84" />
            </div>
            <div className="flex items-center justify-center gap-2 rounded-[14px] bg-white/56 px-4 py-4 text-[15px] font-semibold text-[#2e3a49]">
              <Sparkles size={15} />
              Dock AI
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-10 rounded-[12px] bg-[#f2efff]" />
              <div className="h-10 rounded-[12px] bg-[#ebe9ff]" />
              <div className="h-10 rounded-[12px] bg-[#f3f6ff]" />
              <div className="h-10 rounded-[12px] bg-[#f2efff]" />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <div className="text-[13px] font-semibold text-[#4c5566]">Dock Widgets</div>

        {filteredWidgets.length > 0 ? (
          <div className="mt-4 grid gap-x-4 gap-y-3 sm:grid-cols-3">
            {filteredWidgets.map((widget) => {
              const definition = getPortfolioWidgetDefinition(widget.id);
              const accent = widgetAccent(widget.id);
              const Icon = accent.icon;
              const isSelected = widget.id === selectedWidgetId;
              return (
                <Link
                  key={widget.id}
                  href={buildShowcaseHref({
                    q: query,
                    surface,
                    tab: "library",
                    widget: widget.id,
                  })}
                  className={[
                    "grid grid-cols-[20px_minmax(0,1fr)] items-center gap-3 rounded-[14px] px-2 py-1.5 transition",
                    isSelected
                      ? "bg-[#f5f8ff] shadow-[inset_0_0_0_1px_rgba(49,86,211,0.16)]"
                      : "hover:bg-[#f9fbff]",
                  ].join(" ")}
                >
                  <div className={`grid h-5 w-5 place-items-center rounded-[6px] ${accent.background} ${accent.text}`}>
                    <Icon size={12} />
                  </div>
                  <div className="min-w-0 text-[14px] font-medium text-[#313946]">
                    {definition.surfaces.default.title}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-[18px] border border-dashed border-[#d7dfee] bg-[#fbfcff] px-4 py-5 text-sm text-[#6c7891]">
            No widgets match “{query}”.
          </div>
        )}
      </div>
    </article>
  );
}

export function BfnWidgetShowcase({
  query,
  tab,
  widgetId,
  surface,
}: {
  query: string;
  tab: BfnWidgetShowcaseTab;
  widgetId: string | null;
  surface: PortfolioSurface;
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
          definition.surfaces.default.title,
          definition.domain,
          definition.notes,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : sortedWidgets;
  const selectedWidget = filteredWidgets.find((widget) => widget.id === widgetId)
    ?? filteredWidgets[0]
    ?? null;

  if (tab === "composition") {
    return <BfnEditableDemoComposition />;
  }

  return (
    <main
      className="min-h-screen"
      style={{
        background: [
          "radial-gradient(circle at top left, rgba(203,232,255,0.75) 0%, rgba(203,232,255,0) 26%)",
          "radial-gradient(circle at top right, rgba(230,237,255,0.9) 0%, rgba(230,237,255,0) 30%)",
          "linear-gradient(180deg, #f6f9fd 0%, #edf2f8 100%)",
        ].join(", "),
      }}
    >
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <section className="mx-auto w-full max-w-[900px] rounded-[32px] border border-white/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.88)_0%,rgba(247,250,255,0.82)_100%)] p-6 shadow-[0_28px_80px_rgba(15,23,42,0.08)] backdrop-blur md:p-7">
          <div className="flex flex-col gap-4">
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-[#e8f0fc] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#173f8a]">
              <Library size={14} />
              BFN public demo
            </div>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-[56ch]">
                <h1 className="text-[30px] font-semibold tracking-[-0.05em] text-[#10284d] sm:text-[36px]">
                  Widget library
                </h1>
                <p className="mt-3 text-[15px] leading-7 text-[#55657f]">
                  A compact, screenshot-inspired browser for the real BFN portfolio
                  widgets, still wired to the live widget renderer underneath.
                </p>
              </div>
              <Link
                href={BFN_SAMPLE_PORTAL_PATH}
                className="inline-flex items-center gap-2 rounded-full border border-[#d6e0ef] bg-white px-4 py-2 text-sm font-medium text-[#173f8a] transition hover:border-[#9cb6dc] hover:text-[#10284d]"
              >
                Open full sample portal
                <ExternalLink size={14} />
              </Link>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-[28px] border border-white/80 bg-white/74 p-4 shadow-[0_18px_54px_rgba(15,23,42,0.06)] backdrop-blur sm:mx-auto sm:w-full sm:max-w-[900px] sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-3">
              {(["composition", "library"] as const).map((item) => {
                const isActive = item === tab;
                const Icon = item === "composition" ? LayoutTemplate : PanelsTopLeft;
                return (
                  <Link
                    key={item}
                    href={buildShowcaseHref({
                      q: query,
                      surface,
                      tab: item,
                      widget: item === "library" ? selectedWidget?.id ?? widgetId : null,
                    })}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition ${borderClass(isActive)}`}
                  >
                    <Icon size={16} />
                    {readTabLabel(item)}
                  </Link>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              {(["default", "dropdown", "drilldown"] as const).map((item) => {
                const isActive = item === surface;
                return (
                  <Link
                    key={item}
                    href={buildShowcaseHref({
                      q: query,
                      surface: item,
                      tab: "library",
                      widget: selectedWidget?.id ?? widgetId,
                    })}
                    className={`rounded-full border px-3.5 py-2 text-sm font-medium transition ${borderClass(isActive)}`}
                  >
                    {readSurfaceLabel(item)}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-[980px] gap-6">
          <article className="relative overflow-hidden rounded-[36px] border border-white/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.86)_0%,rgba(247,250,255,0.8)_100%)] p-5 shadow-[0_24px_70px_rgba(15,23,42,0.08)] backdrop-blur sm:p-7">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-32 rounded-full bg-[radial-gradient(circle,rgba(212,233,255,0.55)_0%,rgba(212,233,255,0)_72%)] blur-2xl" />
            <div className="pointer-events-none absolute -left-10 top-40 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(248,226,255,0.5)_0%,rgba(248,226,255,0)_72%)] blur-2xl" />
            <div className="pointer-events-none absolute -right-8 top-48 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(226,248,236,0.56)_0%,rgba(226,248,236,0)_72%)] blur-2xl" />

            <div className="relative">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a7894]">
                    Reference-style browser
                  </div>
                  <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-[#10284d]">
                    Compact widget library
                  </h2>
                </div>
                <div className="rounded-full border border-[#d7e2f1] bg-white/88 px-4 py-2 text-sm font-medium text-[#4f607a]">
                  Surface: {readSurfaceLabel(surface)}
                </div>
              </div>

              <WidgetLibraryPanel
                filteredWidgets={filteredWidgets}
                query={query}
                selectedWidgetId={selectedWidget?.id ?? null}
                surface={surface}
              />
            </div>
          </article>

          <div className="grid gap-6">
            <article className="rounded-[28px] border border-white/80 bg-white/82 p-5 shadow-[0_18px_52px_rgba(15,23,42,0.06)] backdrop-blur">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-[60ch]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a7894]">
                    Live preview
                  </div>
                  <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-[#10284d]">
                    Real widget renderer
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-[#55657f]">
                    The library above matches the compact reference more closely. This
                    section keeps the actual widget surface visible for validation.
                  </p>
                </div>
              </div>
            </article>

            {selectedWidget ? (
              <WidgetLibraryCard
                widget={selectedWidget}
                surface={surface}
              />
            ) : (
              <article className="rounded-[28px] border border-white/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.9)_0%,rgba(247,250,255,0.82)_100%)] p-6 shadow-[0_22px_60px_rgba(15,23,42,0.08)] backdrop-blur">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6a7894]">
                  Widget preview
                </div>
                <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.04em] text-[#10284d]">
                  No widget selected
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#55657f]">
                  Choose a widget from the library panel to preview its real rendered surface.
                </p>
              </article>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
