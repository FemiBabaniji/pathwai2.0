const cx = (...classNames: Array<string | false | null | undefined>) => classNames.filter(Boolean).join(" ");

export const inboxClassNames = {
  bodyText: "coarray-type-note coarray-ws-text-muted",
  caption: "coarray-type-caption coarray-ws-text-faint",
  detailTitle: "coarray-type-control font-medium coarray-ws-text-ink",
  error: "rounded-[4px] border coarray-ws-border-danger coarray-ws-danger-surface px-4 py-3 coarray-type-note coarray-ws-text-danger",
  field: "grid gap-1",
  formInput: "h-10 w-full appearance-none rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 pr-9 coarray-type-note coarray-ws-text-ink outline-none transition coarray-ws-placeholder-faint coarray-ws-focus coarray-ws-input-disabled disabled:cursor-not-allowed disabled:opacity-70",
  header: "grid gap-6 border-b coarray-ws-border pb-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end",
  headerMeta: "coarray-type-note mb-3 truncate coarray-ws-text-muted",
  mono: "coarray-type-mono coarray-ws-text-faint",
  monoPill: "rounded-[4px] border coarray-ws-border coarray-ws-surface px-2 py-1 coarray-type-mono coarray-ws-text-muted",
  page: "coarray-ws-main min-h-[calc(100vh-56px)] coarray-ws-bg-page px-4 py-12 sm:px-8 xl:px-14",
  pageGrid: "mx-auto grid max-w-[1400px] gap-8",
  panel: "overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface",
  panelHeader: "grid gap-2 border-b coarray-ws-border px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center",
  panelToggle: "grid w-full gap-2 px-5 py-4 text-left transition coarray-ws-hover-nav sm:grid-cols-[1fr_auto] sm:items-start",
  primaryButton: "inline-flex items-center justify-center gap-1 rounded-[4px] coarray-ws-primary-control px-3 coarray-type-control transition disabled:cursor-not-allowed disabled:opacity-70",
  row: "grid min-h-16 w-full grid-cols-[minmax(280px,1.6fr)_minmax(132px,0.7fr)_minmax(160px,0.85fr)_minmax(112px,0.5fr)] items-center gap-6 border-b coarray-ws-border px-5 py-4 text-left transition coarray-ws-hover-row",
  rowSelected: "grid min-h-16 w-full grid-cols-[minmax(280px,1.6fr)_minmax(132px,0.7fr)_minmax(160px,0.85fr)_minmax(112px,0.5fr)] items-center gap-6 border-b coarray-ws-border coarray-ws-table-selected px-5 py-4 text-left transition",
  sectionSurface: "rounded-[4px] border coarray-ws-border coarray-ws-bg-raised",
  softBar: "border-t coarray-ws-border coarray-ws-bg-raised px-5 py-4 coarray-type-note coarray-ws-text-muted",
  successReceipt: "mt-2 grid gap-2 rounded-[4px] border coarray-ws-success-surface px-3 py-2 coarray-type-note coarray-ws-text-success",
  table: "min-w-[760px]",
  tableHeader: "grid grid-cols-[minmax(280px,1.6fr)_minmax(132px,0.7fr)_minmax(160px,0.85fr)_minmax(112px,0.5fr)] gap-6 border-b coarray-ws-border coarray-ws-bg-raised px-5 py-3 coarray-type-caption coarray-ws-text-faint",
  tableWrap: "overflow-x-auto border-b coarray-ws-border",
  titleSmall: "coarray-type-control font-medium coarray-ws-text-ink",
  warningText: "coarray-type-note coarray-ws-text-warning",
};

export function inboxCx(...classNames: Array<string | false | null | undefined>) {
  return cx(...classNames);
}
