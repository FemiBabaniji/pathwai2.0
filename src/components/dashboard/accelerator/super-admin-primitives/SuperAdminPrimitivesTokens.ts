import type { WorkspaceTone } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { SuperAdminPrimitiveModule } from "@/lib/accelerator/platform/super-admin-primitives";

const cx = (...classNames: Array<string | false | null | undefined>) => classNames.filter(Boolean).join(" ");

export const primitivesClassNames = {
  bodyText: "coarray-type-note coarray-ws-text-muted",
  caption: "coarray-type-caption coarray-ws-text-faint",
  detailGrid: "grid min-w-0 gap-5 border-t coarray-ws-border px-5 pb-5 pt-4 xl:grid-cols-[minmax(0,1fr)_minmax(288px,336px)] xl:items-start",
  documentCanvas: "grid min-w-0 overflow-hidden rounded-[12px] border coarray-ws-border coarray-ws-surface md:grid-cols-[minmax(0,8fr)_minmax(280px,3fr)]",
  documentCanvasExpanded: "grid min-w-0 overflow-hidden rounded-[12px] border coarray-ws-border coarray-ws-surface md:grid-cols-[minmax(0,6fr)_minmax(360px,4fr)]",
  documentCanvasSourceFocus: "fixed inset-y-[56px] left-0 right-0 z-40 grid min-w-0 overflow-hidden border-l coarray-ws-border coarray-ws-surface md:left-[216px]",
  documentCommandBar: "flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between",
  documentCommandButton: "inline-flex h-11 items-center justify-center gap-2 rounded-[4px] border coarray-ws-border coarray-ws-surface px-4 coarray-type-control coarray-ws-text-ink transition coarray-ws-hover-row disabled:cursor-not-allowed disabled:opacity-40",
  documentCommandPrimary: "inline-flex h-11 items-center justify-center gap-2 rounded-[4px] coarray-ws-primary-control px-4 coarray-type-control transition disabled:cursor-not-allowed disabled:opacity-40",
  documentDropZone: "relative grid min-h-[680px] place-items-center overflow-hidden rounded-[10px] border-2 border-dotted border-[var(--coarray-workspace-ink-faint)] coarray-ws-surface px-8 py-10 text-center transition coarray-ws-hover-row",
  documentDropZoneActive: "relative grid min-h-[680px] place-items-center overflow-hidden rounded-[10px] border-2 border-dotted border-[var(--coarray-workspace-info)] bg-[var(--coarray-workspace-tone-info-bg)] px-8 py-10 text-center transition",
  documentElementAddButton: "inline-flex h-10 w-full items-center justify-center gap-2 rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 coarray-type-control coarray-ws-text-ink transition coarray-ws-hover-row",
  documentElementBuilderField: "h-10 min-w-0 rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 coarray-type-control coarray-ws-text-ink outline-none transition coarray-ws-focus placeholder:coarray-ws-text-faint",
  documentElementBuilderRow: "grid min-w-0 gap-3 rounded-[6px] border coarray-ws-border coarray-ws-bg-raised p-3",
  documentElementField: "min-h-[44px] min-w-0 rounded-[6px] border coarray-ws-border coarray-ws-surface px-3 py-2 coarray-type-control coarray-ws-text-ink outline-none",
  documentElementLabel: "coarray-type-note coarray-ws-text-muted",
  documentExtractPane: "grid min-w-0 content-start gap-5 px-5 py-6",
  documentFileBubble: "w-[184px] max-w-[184px] rounded-full bg-[var(--coarray-workspace-info)] px-4 py-2 text-center coarray-type-note text-white shadow-[0_10px_24px_rgba(30,93,136,0.16)]",
  documentFileCard: "grid w-[184px] justify-items-center gap-3 text-center transition hover:-translate-y-0.5",
  documentFileThumbnail: "grid h-[148px] w-[116px] place-items-center rounded-[10px] border coarray-ws-border bg-[var(--coarray-workspace-on-ink)] coarray-type-control coarray-ws-text-ink coarray-ws-shadow-soft",
  documentFileTray: "absolute left-10 top-10 z-10 grid max-w-[calc(100%-80px)] grid-cols-[repeat(auto-fill,minmax(184px,184px))] gap-x-8 gap-y-7 text-left",
  documentFocusButton: "absolute right-8 top-8 z-20 inline-flex h-9 items-center justify-center gap-2 rounded-[4px] border coarray-ws-border coarray-ws-bg-raised px-3 coarray-type-control coarray-ws-text-ink coarray-ws-shadow-soft transition coarray-ws-hover-nav",
  documentPreview: "absolute inset-8 z-10 min-w-0 overflow-hidden rounded-[10px] border coarray-ws-border bg-[var(--coarray-workspace-on-ink)] coarray-ws-shadow-soft",
  documentPreviewCloseButton: "absolute left-4 top-4 z-20 inline-flex h-9 items-center justify-center gap-2 rounded-[4px] border coarray-ws-border coarray-ws-bg-raised px-3 coarray-type-control coarray-ws-text-ink coarray-ws-shadow-soft transition coarray-ws-hover-nav",
  documentPreviewFocused: "absolute inset-8 z-10 min-w-0 overflow-hidden rounded-[10px] border coarray-ws-border bg-[var(--coarray-workspace-on-ink)] coarray-ws-shadow-soft",
  documentPreviewPage: "h-full w-full overflow-hidden",
  documentReviewValueCell: "min-h-10 min-w-0 rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 py-2 coarray-type-control coarray-ws-text-ink",
  documentReviewProvenanceButton: "inline-flex min-w-0 items-center rounded-[4px] border coarray-ws-border coarray-ws-surface px-2 py-1 coarray-type-caption coarray-ws-text-muted transition coarray-ws-hover-row",
  documentLineGrid: "grid min-w-0 gap-2 sm:grid-cols-[28px_minmax(0,1fr)_minmax(112px,0.34fr)] sm:items-center",
  documentPaper: "mx-auto grid w-full max-w-[460px] gap-5 rounded-[8px] border coarray-ws-border coarray-ws-surface px-6 py-6 coarray-ws-shadow-soft",
  documentRail: "hidden border-r coarray-ws-border coarray-ws-bg-raised py-8 lg:grid lg:content-start lg:justify-items-center lg:gap-7",
  documentRailIcon: "grid h-9 w-9 place-items-center rounded-[4px] coarray-ws-text-faint transition coarray-ws-hover-nav",
  documentSourcePane: "relative grid min-h-[760px] min-w-0 content-stretch gap-4 border-b coarray-ws-border coarray-ws-bg-page px-6 py-6 md:border-b-0 md:border-r",
  documentSourcePaneActive: "relative grid min-h-[760px] min-w-0 content-stretch gap-4 border-b coarray-ws-border bg-[var(--coarray-workspace-tone-info-bg)] px-6 py-6 md:border-b-0 md:border-r",
  documentSurfaceAddButton: "inline-flex h-9 items-center justify-center gap-2 rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 coarray-type-control coarray-ws-text-ink transition coarray-ws-hover-row",
  documentSurfaceButton: "grid min-h-10 min-w-[128px] place-items-start rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 py-2 text-left transition coarray-ws-hover-row",
  documentSurfaceStatusRow: "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 py-2",
  documentSurfacesPane: "grid min-w-0 gap-3 border-t coarray-ws-border pt-5",
  documentWorkbench: "grid min-w-0 gap-6",
  field: "grid gap-1",
  header: "grid gap-6 border-b coarray-ws-border pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)] lg:items-end",
  headerMeta: "coarray-type-note mb-3 truncate coarray-ws-text-muted",
  link: "inline-flex min-w-0 items-center gap-1 rounded-[4px] font-medium underline coarray-ws-link-underline underline-offset-2 transition",
  metricCell: "grid min-w-0 gap-1 border-b coarray-ws-border px-5 py-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0",
  metricLabel: "coarray-type-caption coarray-ws-text-faint",
  metricRail: "grid min-w-0 overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface sm:grid-cols-4",
  metricValue: "coarray-type-control font-medium coarray-ws-text-ink",
  moduleButton: "grid min-h-[112px] w-full gap-5 px-7 py-6 text-left transition coarray-ws-hover-row md:grid-cols-[minmax(0,1fr)_minmax(112px,auto)] md:items-center",
  moduleCard: "min-w-0 overflow-hidden rounded-[8px] border coarray-ws-border coarray-ws-surface coarray-ws-shadow-soft transition-colors",
  moduleCardExpanded: "min-w-0 overflow-hidden rounded-[8px] border coarray-ws-border-strong coarray-ws-surface coarray-ws-shadow transition-colors",
  moduleDescription: "coarray-type-body mt-3 max-w-[820px] coarray-ws-text-muted",
  moduleGroup: "grid gap-4",
  moduleGroupHeader: "coarray-type-caption flex items-center justify-between coarray-ws-text-faint",
  moduleGroupShell: "grid gap-5",
  moduleMeta: "coarray-type-note mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 coarray-ws-text-muted",
  moduleRunMeta: "grid gap-1 text-left md:text-right",
  moduleSummary: "flex min-w-0 flex-wrap items-center gap-3",
  page: "coarray-ws-main min-h-[calc(100vh-56px)] coarray-ws-bg-page px-4 py-12 sm:px-8 xl:px-14",
  pageGrid: "mx-auto grid min-w-0 max-w-[1400px] gap-8",
  panel: "min-w-0 overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface",
  primitiveSublistButton: "grid min-h-[72px] w-full gap-3 px-5 py-4 text-left transition coarray-ws-hover-row md:grid-cols-[minmax(0,1fr)_minmax(104px,auto)] md:items-center",
  primitiveSublistDescription: "coarray-type-note mt-2 max-w-[760px] coarray-ws-text-muted",
  primitiveSublistItem: "min-w-0 overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface transition-colors",
  primitiveSublistItemExpanded: "min-w-0 overflow-hidden rounded-[4px] border coarray-ws-border-strong coarray-ws-surface coarray-ws-shadow-soft transition-colors",
  primitiveSublistMeta: "grid gap-1 text-left md:text-right",
  primitiveSublistSummary: "flex min-w-0 flex-wrap items-center gap-2",
  runHeader: "hidden gap-6 border-b coarray-ws-border coarray-ws-bg-raised px-5 py-3 coarray-type-caption coarray-ws-text-faint md:grid md:grid-cols-[minmax(240px,0.75fr)_minmax(320px,1.25fr)_minmax(96px,auto)_minmax(96px,auto)]",
  runMobileLabel: "coarray-type-caption coarray-ws-text-faint md:hidden",
  runRow: "grid min-w-0 gap-3 border-b coarray-ws-border px-5 py-4 last:border-b-0 md:grid-cols-[minmax(240px,0.75fr)_minmax(320px,1.25fr)_minmax(96px,auto)_minmax(96px,auto)] md:items-center md:gap-6",
  runtimeButton: "inline-flex h-9 w-[112px] shrink-0 items-center justify-center gap-1.5 coarray-ws-primary-control coarray-type-caption transition disabled:cursor-not-allowed disabled:opacity-60",
  runtimeControl: "flex min-w-0 overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface",
  runtimeLink: "inline-flex max-w-full items-center gap-1 rounded-[4px] coarray-ws-bg-raised px-2 py-1 coarray-type-caption coarray-ws-text-ink transition coarray-ws-hover-nav",
  runtimeMeta: "flex flex-wrap gap-x-2 gap-y-1 coarray-type-caption coarray-ws-text-faint",
  runtimeSelect: "h-9 w-full appearance-none coarray-ws-surface px-3 pr-8 coarray-type-note coarray-ws-text-ink outline-none coarray-ws-focus",
  runtimeShell: "grid min-w-0 gap-2",
  schemaColumn: "min-w-0",
  schemaField: "coarray-type-caption grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-[4px] border coarray-ws-border coarray-ws-bg-raised px-2 py-1",
  schemaGrid: "mt-4 grid min-w-0 gap-3 md:grid-cols-2",
  section: "grid min-w-0 gap-3",
  select: "coarray-type-control h-10 w-full appearance-none rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 pr-9 coarray-ws-text-ink outline-none transition coarray-ws-focus",
  token: "inline-flex max-w-full min-w-0 rounded-[4px] coarray-ws-bg-raised px-2 py-1 coarray-type-mono coarray-ws-text-ink",
  title: "coarray-type-page-title coarray-ws-text-ink",
} as const;

export function primitivesCx(...classNames: Array<string | false | null | undefined>) {
  return cx(...classNames);
}

export function primitiveStatusTone(status: SuperAdminPrimitiveModule["status"]): WorkspaceTone {
  if (status === "ready") return "success";
  if (status === "blocked") return "warning";
  return "default";
}

export function primitiveBindingTone(status: SuperAdminPrimitiveModule["bindingStatus"]): WorkspaceTone {
  if (status === "connected") return "success";
  if (status === "disabled") return "warning";
  return "default";
}
