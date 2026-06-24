import type { WorkspaceTone } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";

const cx = (...classNames: Array<string | false | null | undefined>) => classNames.filter(Boolean).join(" ");

export type McpStatus = "live" | "blocked" | "off";

export const mcpClassNames = {
  bodyText: "coarray-type-note coarray-ws-text-muted",
  caption: "coarray-type-caption coarray-ws-text-faint",
  codeBlock: "min-w-0 max-w-full overflow-x-auto rounded-[4px] coarray-ws-ink-bg p-4 coarray-type-mono coarray-ws-text-on-ink",
  copyButton: "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border coarray-ws-border coarray-ws-bg-raised px-2 coarray-type-caption coarray-ws-text-muted transition coarray-ws-hover-border-ink coarray-ws-hover-nav",
  detailContent: "grid min-w-0 gap-4 border-t coarray-ws-border px-5 pb-5 pt-4",
  detailSummary: "grid min-h-16 cursor-pointer list-none items-center gap-4 px-5 py-4 outline-none transition coarray-ws-hover-row focus-visible:ring-4 coarray-ws-focus sm:grid-cols-[minmax(260px,1fr)_minmax(180px,0.5fr)_minmax(120px,auto)_24px] [&::-webkit-details-marker]:hidden",
  detailTitle: "coarray-type-control font-medium coarray-ws-text-ink",
  endpointGrid: "grid min-w-0 overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface lg:grid-cols-2",
  endpointRow: "grid min-w-0 gap-4 border-b coarray-ws-border px-5 py-4 last:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0",
  field: "grid gap-1",
  header: "grid gap-6 border-b coarray-ws-border pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)_minmax(280px,360px)] lg:items-end",
  headerMeta: "coarray-type-note mb-3 truncate coarray-ws-text-muted",
  labelPair: "grid min-w-0 gap-1",
  mono: "coarray-type-mono coarray-ws-text-muted",
  monoPill: "inline-flex max-w-full items-center rounded-[4px] border coarray-ws-border coarray-ws-bg-raised px-2 py-1 coarray-type-mono coarray-ws-text-muted",
  page: "coarray-ws-main min-h-[calc(100vh-56px)] coarray-ws-bg-page px-4 py-12 sm:px-8 xl:px-14",
  pageGrid: "mx-auto grid min-w-0 max-w-[1400px] gap-8",
  panel: "min-w-0 overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface",
  rowHeader: "hidden gap-6 border-b coarray-ws-border coarray-ws-bg-raised px-5 py-3 coarray-type-caption coarray-ws-text-faint sm:grid",
  rowShell: "grid min-h-16 min-w-0 items-start gap-2 border-b coarray-ws-border px-5 py-4 last:border-b-0 sm:items-center sm:gap-6",
  section: "grid min-w-0 gap-3",
  sectionBar: "flex min-w-0 flex-wrap items-end justify-between gap-3",
  select: "coarray-type-control h-10 w-full appearance-none rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 pr-9 coarray-ws-text-ink outline-none transition coarray-ws-focus coarray-ws-input-disabled disabled:cursor-not-allowed disabled:opacity-70",
  tableScroller: "overflow-x-auto",
  title: "coarray-type-page-title coarray-ws-text-ink",
} as const;

export function mcpCx(...classNames: Array<string | false | null | undefined>) {
  return cx(...classNames);
}

export function mcpStatusLabel(status: McpStatus) {
  if (status === "live") return "live";
  if (status === "blocked") return "blocked";
  return "off";
}

export function mcpStatusTone(status: McpStatus): WorkspaceTone {
  if (status === "live") return "success";
  if (status === "blocked") return "warning";
  return "default";
}
