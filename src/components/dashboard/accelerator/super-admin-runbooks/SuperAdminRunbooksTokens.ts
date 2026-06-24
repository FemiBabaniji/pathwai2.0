const cx = (...classNames: Array<string | false | null | undefined>) => classNames.filter(Boolean).join(" ");

export const runbookClassNames = {
  bodyText: "coarray-type-body coarray-ws-text-muted",
  caption: "coarray-type-caption coarray-ws-text-faint",
  detailPanel: "rounded-[4px] border coarray-ws-border coarray-ws-bg-raised p-3",
  emptyPanel: "grid min-h-[220px] place-items-center rounded-[4px] border coarray-ws-border coarray-ws-surface px-6 py-12 text-center",
  field: "grid gap-1",
  flowAction: "inline-flex h-10 items-center justify-center rounded-[4px] border coarray-ws-border coarray-ws-surface px-4 coarray-type-note coarray-ws-text-ink transition coarray-ws-hover-nav",
  flowBlock: "grid min-h-[220px] gap-3 rounded-[4px] border coarray-ws-border coarray-ws-bg-raised p-3",
  flowConnector: "h-px w-full coarray-ws-surface-soft",
  flowHint: "text-[14px] leading-6 coarray-ws-text-muted",
  flowInput: "min-h-10 w-full rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 text-[14px] leading-6 coarray-ws-text-ink outline-none transition coarray-ws-focus",
  flowTextarea: "min-h-[132px] w-full resize-y rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 py-3 text-[14px] leading-6 coarray-ws-text-ink outline-none transition coarray-ws-focus",
  header: "grid gap-6 border-b coarray-ws-border pb-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start",
  headerMeta: "coarray-type-note mb-3 truncate coarray-ws-text-muted",
  link: "font-medium underline coarray-ws-link-underline underline-offset-2 transition",
  listPanel: "overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface",
  listRow: "block w-full border-b coarray-ws-border px-5 py-4 text-left transition coarray-ws-hover-row last:border-b-0",
  listRowSelected: "block w-full border-b coarray-ws-border coarray-ws-table-selected px-5 py-4 text-left transition last:border-b-0",
  page: "coarray-ws-main min-h-[calc(100vh-56px)] coarray-ws-bg-page px-4 py-8 sm:px-8 xl:px-14",
  pageGrid: "mx-auto grid max-w-[1240px] gap-6",
  panel: "overflow-hidden rounded-[6px] border coarray-ws-border coarray-ws-surface shadow-[0_1px_2px_rgba(26,26,26,0.04)]",
  panelHeader: "grid gap-3 border-b coarray-ws-border px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-start",
  primaryButton: "inline-flex h-10 items-center justify-center rounded-[4px] coarray-ws-primary-control px-4 coarray-type-control transition disabled:cursor-not-allowed disabled:opacity-70",
  sectionGrid: "grid gap-4",
  select: "coarray-type-note h-11 w-full appearance-none rounded-[4px] border coarray-ws-border coarray-ws-surface px-3 pr-9 coarray-ws-text-ink outline-none transition coarray-ws-focus",
  split: "grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)]",
  title: "coarray-type-page-title coarray-ws-text-ink",
  titleSmall: "coarray-type-body font-medium coarray-ws-text-ink",
} as const;

export function runbookCx(...classNames: Array<string | false | null | undefined>) {
  return cx(...classNames);
}
