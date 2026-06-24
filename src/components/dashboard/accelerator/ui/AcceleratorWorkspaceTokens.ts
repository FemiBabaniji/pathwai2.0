import type { CSSProperties } from "react";

export type WorkspaceTone = "default" | "success" | "warning" | "danger" | "accent";
export type WorkspaceEntityTone = "accent" | "default" | "info" | "success";
export type WorkspaceActionButtonSize = "compact" | "page";
export type WorkspaceActionButtonVariant = "primary" | "secondary";
export type WorkspaceStatusPillSize = "compact" | "table";

export const workspacePalette = {
  accent: "var(--coarray-workspace-accent)",
  accentHover: "var(--coarray-workspace-accent-hover)",
  activeShadow: "var(--coarray-workspace-active-shadow)",
  bg: "var(--coarray-workspace-bg)",
  bgRaised: "var(--coarray-workspace-bg-raised)",
  danger: "var(--coarray-workspace-danger)",
  drawerOverlay: "var(--coarray-workspace-drawer-overlay)",
  focus: "var(--coarray-workspace-focus)",
  info: "var(--coarray-workspace-info)",
  ink: "var(--coarray-workspace-ink)",
  inkFaint: "var(--coarray-workspace-ink-faint)",
  inkMuted: "var(--coarray-workspace-ink-muted)",
  line: "var(--coarray-workspace-line)",
  lineStrong: "var(--coarray-workspace-line-strong)",
  navActive: "var(--coarray-workspace-nav-active)",
  overlay: "var(--coarray-workspace-overlay)",
  rowHover: "var(--coarray-workspace-row-hover)",
  selected: "var(--coarray-workspace-selected)",
  shadow: "var(--coarray-workspace-shadow)",
  shadowDrawer: "var(--coarray-workspace-shadow-drawer)",
  shadowSoft: "var(--coarray-workspace-shadow-soft)",
  success: "var(--coarray-workspace-success)",
  surface: "var(--coarray-workspace-surface)",
  surfaceSoft: "var(--coarray-workspace-surface-soft)",
  toneAccentBg: "var(--coarray-workspace-tone-accent-bg)",
  toneAccentBorder: "var(--coarray-workspace-tone-accent-border)",
  toneAccentStrongBg: "var(--coarray-workspace-tone-accent-strong-bg)",
  toneDangerBg: "var(--coarray-workspace-tone-danger-bg)",
  toneDangerBorder: "var(--coarray-workspace-tone-danger-border)",
  toneDefaultBg: "var(--coarray-workspace-tone-default-bg)",
  toneDefaultBorder: "var(--coarray-workspace-tone-default-border)",
  toneDefaultStrongBg: "var(--coarray-workspace-tone-default-strong-bg)",
  toneInfoBg: "var(--coarray-workspace-tone-info-bg)",
  toneSuccessBg: "var(--coarray-workspace-tone-success-bg)",
  toneSuccessBorder: "var(--coarray-workspace-tone-success-border)",
  toneWarningBg: "var(--coarray-workspace-tone-warning-bg)",
  toneWarningBorder: "var(--coarray-workspace-tone-warning-border)",
  warning: "var(--coarray-workspace-warning)",
  white: "var(--coarray-workspace-on-ink)",
} as const;

export const toneStyles: Record<WorkspaceTone, { background: string; border: string; color: string; dot: string }> = {
  accent: { background: workspacePalette.toneAccentBg, border: workspacePalette.toneAccentBorder, color: workspacePalette.ink, dot: workspacePalette.accent },
  danger: { background: workspacePalette.toneDangerBg, border: workspacePalette.toneDangerBorder, color: workspacePalette.danger, dot: workspacePalette.danger },
  default: { background: workspacePalette.toneDefaultBg, border: workspacePalette.toneDefaultBorder, color: workspacePalette.inkMuted, dot: workspacePalette.inkFaint },
  success: { background: workspacePalette.toneSuccessBg, border: workspacePalette.toneSuccessBorder, color: workspacePalette.success, dot: workspacePalette.success },
  warning: { background: workspacePalette.toneWarningBg, border: workspacePalette.toneWarningBorder, color: workspacePalette.warning, dot: workspacePalette.warning },
};

const cx = (...classNames: Array<string | false | null | undefined>) => classNames.filter(Boolean).join(" ");

export const workspaceClassTokens = {
  border: {
    default: "coarray-ws-border",
    strong: "coarray-ws-border-strong",
  },
  effect: {
    active: "coarray-ws-focus",
    drawerShadow: "coarray-ws-shadow-drawer",
    hoverBorder: "coarray-ws-hover-border-ink",
    hoverNav: "coarray-ws-hover-nav",
    hoverRow: "coarray-ws-hover-row",
    linkUnderline: "coarray-ws-link-underline",
    shadow: "coarray-ws-shadow",
    shadowSoft: "coarray-ws-shadow-soft",
  },
  radius: {
    circle: "rounded-full",
    control: "rounded-[4px]",
    panel: "rounded-[8px]",
  },
  surface: {
    accent: "coarray-ws-accent-bg",
    ink: "coarray-ws-ink-bg",
    page: "coarray-ws-bg-page",
    raised: "coarray-ws-bg-raised",
    soft: "coarray-ws-surface-soft",
    surface: "coarray-ws-surface",
  },
  text: {
    faint: "coarray-ws-text-faint",
    info: "coarray-ws-text-info",
    ink: "coarray-ws-text-ink",
    muted: "coarray-ws-text-muted",
    onInk: "coarray-ws-text-on-ink",
    placeholder: "coarray-ws-placeholder-faint",
  },
  type: {
    body: "coarray-type-body",
    caption: "coarray-type-caption",
    chrome: "coarray-type-note",
    control: "coarray-type-control",
    mono: "coarray-type-mono",
    pageTitle: "coarray-type-page-title",
    sectionTitle: "coarray-type-section-title",
    tableHeader: "coarray-type-caption",
    tinyCaps: "coarray-type-caption",
  },
} as const;

export const acceleratorWorkspaceActionClassName =
  cx(
    "inline-flex h-8 items-center justify-center gap-2 border px-3 font-medium transition disabled:cursor-not-allowed disabled:opacity-60",
    workspaceClassTokens.radius.control,
    workspaceClassTokens.border.strong,
    workspaceClassTokens.surface.surface,
    workspaceClassTokens.text.ink,
    workspaceClassTokens.type.caption,
    workspaceClassTokens.effect.hoverBorder,
  );

export const workspaceActionButtonBaseClassName =
  cx(
    "inline-flex shrink-0 items-center justify-center border font-medium leading-none transition disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-4",
    workspaceClassTokens.effect.active,
  );

export const workspaceActionButtonSizeClassNames: Record<WorkspaceActionButtonSize, string> = {
  compact: cx("h-8 gap-2 px-3 text-[12px]", workspaceClassTokens.radius.control),
  page: cx("h-10 gap-2 px-4", workspaceClassTokens.radius.control, workspaceClassTokens.type.control),
};

export const workspaceActionButtonVariantStyles: Record<WorkspaceActionButtonVariant, CSSProperties> = {
  primary: {
    background: workspacePalette.accent,
    borderColor: workspacePalette.accent,
    color: workspacePalette.ink,
    boxShadow: "none",
  },
  secondary: {
    background: workspacePalette.surface,
    borderColor: workspacePalette.lineStrong,
    color: workspacePalette.ink,
  },
};

export const workspaceMenuClassNames = {
  action: cx(
    "flex w-full items-center px-3 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-60",
    workspaceClassTokens.radius.control,
    workspaceClassTokens.type.chrome,
    workspaceClassTokens.text.muted,
    workspaceClassTokens.effect.hoverNav,
  ),
  surface: cx("absolute right-0 top-8 z-20 min-w-[176px] border p-1", workspaceClassTokens.radius.control),
};

export const workspaceBadgeClassNames = {
  badge: cx("inline-flex w-fit items-center border px-2 py-0.5 text-[11px] font-medium leading-4", workspaceClassTokens.radius.control),
  statusLabel: "truncate",
  statusPill: "inline-flex max-w-full items-center border font-medium",
};

export const workspaceStatusPillSizeClassNames: Record<WorkspaceStatusPillSize, string> = {
  compact: "gap-1.5 rounded-full px-2 py-0.5 text-[11px] leading-4",
  table: "gap-1.5 rounded-full px-2 py-0.5 text-[12px] leading-4",
};

export const workspaceStatusPillDotSizeClassNames: Record<WorkspaceStatusPillSize, string> = {
  compact: "h-1.5 w-1.5",
  table: "h-1.5 w-1.5",
};

export const workspaceIndexSurfaceDefaults = {
  searchPlaceholder: "Search",
};

export const workspaceShellClassNames = {
  contentInset: "px-4 sm:px-8 xl:px-14",
  dividerBorder: workspaceClassTokens.border.default,
  pageSurface: workspaceClassTokens.surface.page,
};

export const workspaceLayoutClassNames = {
  builderSplit: "grid min-h-[calc(100vh-56px)] items-start coarray-ws-bg-page lg:grid-cols-[minmax(624px,760px)_minmax(360px,1fr)] xl:grid-cols-[760px_minmax(384px,1fr)]",
  builderSplitCollapsedEditor: "grid min-h-[calc(100vh-120px)] lg:grid-cols-[80px_minmax(0,1fr)]",
  builderSplitCompactEditor: "grid min-h-[calc(100vh-56px)] items-start coarray-ws-bg-page lg:grid-cols-[minmax(624px,760px)_minmax(360px,1fr)] xl:grid-cols-[760px_minmax(384px,1fr)]",
  portalBuilderEditorPane: "portal-builder-questionnaire-pane",
  portalBuilderFrame: "portal-builder-frame",
  portalBuilderFrameCollapsed: "is-collapsed",
  portalBuilderPreviewPane: "portal-builder-preview-pane",
  portalBuilderQuestionnaireBlank: "is-blank",
  portalBuilderQuestionnairePreviewing: "is-previewing",
  portalBuilderQuestionnaireRoot: "bfnq-root portal-builder-questionnaire",
  drawerCloseButton: cx("grid h-8 w-8 place-items-center transition", workspaceClassTokens.radius.control, workspaceClassTokens.text.muted, workspaceClassTokens.effect.hoverNav),
  drawerHeader: "flex h-14 items-center justify-between border-b px-4",
  drawerOverlay: "absolute inset-0 coarray-ws-drawer-overlay",
  drawerPanel: cx("absolute inset-y-0 left-0 flex w-[min(84vw,296px)] flex-col overflow-hidden border-r", workspaceClassTokens.surface.page, workspaceClassTokens.effect.drawerShadow),
  drawerRoot: "fixed inset-0 z-[120] lg:hidden",
  drawerTitle: "text-[13px] font-medium leading-5 coarray-ws-text-ink",
  main: "min-h-screen overflow-x-hidden coarray-ws-bg-page coarray-ws-text-ink coarray-ws-main",
  mainGrid: "grid min-h-[calc(100vh-56px)] min-w-0 lg:grid-cols-[216px_minmax(0,1fr)]",
  mobileNavButton: cx("grid h-8 w-8 place-items-center border transition lg:hidden", workspaceClassTokens.radius.control, workspaceClassTokens.surface.surface, workspaceClassTokens.text.muted, workspaceClassTokens.effect.hoverNav),
  notice: cx("mx-4 mt-4 border px-4 py-3 sm:mx-8 xl:mx-14", workspaceClassTokens.radius.control, workspaceClassTokens.surface.surface, workspaceClassTokens.type.chrome, workspaceClassTokens.text.muted),
  screenReaderOnly: "sr-only",
  section: "min-w-0 overflow-hidden coarray-ws-bg-page",
  unavailableShell: "p-8",
  unavailableSurface: cx("border p-5", workspaceClassTokens.radius.control, workspaceClassTokens.surface.surface, workspaceClassTokens.type.control, workspaceClassTokens.text.muted),
};

export const workspaceTopbarClassNames = {
  actions: "flex shrink-0 items-center gap-2 self-end sm:self-auto",
  breadcrumb: cx("truncate", workspaceClassTokens.text.muted),
  current: cx("truncate font-semibold", workspaceClassTokens.text.ink),
  group: cx("flex min-w-0 flex-wrap items-center gap-2 sm:gap-3", workspaceClassTokens.type.chrome),
  itemPair: "contents",
  scope: cx("inline-flex h-8 max-w-full items-center gap-2 border px-3 font-medium", workspaceClassTokens.radius.control, workspaceClassTokens.border.default, workspaceClassTokens.surface.surface, workspaceClassTokens.text.ink),
  scopeIcon: "grid h-4 w-4 place-items-center",
  scopeLabel: "truncate",
  separator: cx("h-3.5 w-3.5 shrink-0", workspaceClassTokens.text.faint),
  shell: cx("flex min-h-14 flex-col gap-2 border-b px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-5", workspaceClassTokens.surface.raised),
};

export const workspaceUserChipClassNames = {
  avatar: cx("grid h-6 w-6 place-items-center text-[10px] font-semibold leading-none", workspaceClassTokens.radius.circle, workspaceClassTokens.surface.ink, workspaceClassTokens.text.onInk),
  label: "hidden max-w-[224px] truncate sm:inline",
  shell: cx("inline-flex h-8 items-center gap-2", workspaceClassTokens.type.caption, workspaceClassTokens.text.muted),
};

export const workspacePageHeaderClassNames = {
  actions: "flex shrink-0 flex-wrap items-center gap-2",
  body: "flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between",
  description: cx("mt-3 max-w-[720px]", workspaceClassTokens.type.body, workspaceClassTokens.text.muted),
  eyebrow: cx("mb-3", workspaceClassTokens.type.caption, workspaceClassTokens.text.faint),
  shell: "border-b py-12",
  textBlock: "min-w-0",
  title: cx(workspaceClassTokens.type.pageTitle, workspaceClassTokens.text.ink),
};

export const workspaceTableToolbarClassNames = {
  actions: "flex min-w-0 items-center gap-3 sm:ml-auto",
  filterButton: cx("inline-flex h-8 items-center gap-1.5 px-3 font-medium transition", workspaceClassTokens.radius.control, workspaceClassTokens.type.chrome),
  filterButtonChevron: cx("h-3 w-3", workspaceClassTokens.text.faint),
  filterCount: "text-[11px] leading-4 tabular-nums",
  filterGroup: cx("inline-flex gap-1 border p-1", workspaceClassTokens.radius.control, workspaceClassTokens.border.default, workspaceClassTokens.surface.soft),
  filterIcon: "grid h-4 w-4 place-items-center",
  filterShell: "-mx-2 flex min-w-0 gap-3 overflow-x-auto px-2",
  filterTab: cx("inline-flex h-11 shrink-0 items-center gap-2 px-2 font-normal transition", workspaceClassTokens.radius.control, workspaceClassTokens.type.control),
  iconButton: "grid h-8 w-8 place-items-center rounded-[4px] transition",
  searchIcon: cx("pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2", workspaceClassTokens.text.faint),
  searchInput: cx("h-9 w-full min-w-0 border pl-9 pr-3 outline-none transition sm:w-[256px]", workspaceClassTokens.radius.control, workspaceClassTokens.border.default, workspaceClassTokens.surface.surface, workspaceClassTokens.type.chrome, workspaceClassTokens.text.ink, workspaceClassTokens.text.placeholder, workspaceClassTokens.effect.active),
  searchShell: "relative block",
  shell: "flex min-h-14 flex-col gap-3 border-b py-0 sm:flex-row sm:items-center sm:justify-between",
};

export const workspaceTableClassNames = {
  cell: "px-4 py-4 align-middle",
  emptyState: "px-6 py-12 text-center",
  entityInner: "min-w-0",
  entityShell: "flex min-w-0 items-center gap-3",
  entitySubtitle: cx("truncate", workspaceClassTokens.type.mono, workspaceClassTokens.text.faint),
  entityTitle: cx("truncate font-medium", workspaceClassTokens.type.control, workspaceClassTokens.text.ink),
  headerCell: cx("px-4 py-3", workspaceClassTokens.type.tableHeader, workspaceClassTokens.text.faint),
  iconTile: "grid h-7 w-7 shrink-0 place-items-center rounded-[4px]",
  inlineEntityLabel: cx("truncate", workspaceClassTokens.type.control, workspaceClassTokens.text.ink),
  inlineEntityShell: "flex min-w-0 items-center gap-2",
  initialsBadge: "grid h-5 min-w-5 shrink-0 place-items-center rounded-[4px] px-1 text-[9px] font-semibold leading-none",
  linkMono: cx("underline underline-offset-2 transition", workspaceClassTokens.type.mono, workspaceClassTokens.text.ink, workspaceClassTokens.effect.linkUnderline),
  linkMuted: cx("font-medium underline underline-offset-2 transition", workspaceClassTokens.type.chrome, workspaceClassTokens.text.ink, workspaceClassTokens.effect.linkUnderline),
  mobileCard: cx("border-b px-4 py-4 last:border-b-0", workspaceClassTokens.border.default),
  mobileCardBody: "mt-4 grid gap-3",
  mobileCell: "grid min-w-0 gap-1",
  mobileCellLabel: cx(workspaceClassTokens.type.tableHeader, workspaceClassTokens.text.faint),
  mobileCellValue: "min-w-0 break-words",
  mobileShell: "sm:hidden",
  noticeCell: cx("px-4 py-10", workspaceClassTokens.type.body, workspaceClassTokens.text.muted),
  row: cx("border-b align-middle transition last:border-b-0", workspaceClassTokens.border.default, workspaceClassTokens.effect.hoverRow),
  rowAction: "cursor-pointer",
  scroller: "overflow-x-auto",
  shell: "min-w-0 overflow-hidden",
  table: "w-full table-fixed border-collapse",
  theadRow: "border-b coarray-ws-border",
  valueMono: cx(workspaceClassTokens.type.mono, workspaceClassTokens.text.muted),
  valueMuted: cx(workspaceClassTokens.type.control, workspaceClassTokens.text.muted),
};

export const workspaceSidebarClassNames = {
  count: "inline-flex h-5 min-w-5 items-center justify-center rounded-full coarray-ws-accent-bg px-1.5 text-[11px] font-medium leading-none coarray-ws-text-ink",
  drawerShell: "block h-full min-h-0 overflow-y-auto border-r-0 coarray-ws-bg-page px-3 py-5",
  footer: "mt-6",
  groupGrid: "grid gap-1",
  groupLabel: cx("mb-2 px-3", workspaceClassTokens.type.tinyCaps, workspaceClassTokens.text.faint),
  groups: "grid gap-7",
  header: "mb-6 flex items-center gap-3 px-3",
  headerIcon: cx("grid h-8 w-8 place-items-center rounded-[4px]", workspaceClassTokens.surface.ink, workspaceClassTokens.text.onInk),
  headerText: "min-w-0",
  item: cx("flex h-9 items-center gap-3 px-3 text-left transition", workspaceClassTokens.radius.control, workspaceClassTokens.type.control, workspaceClassTokens.effect.hoverNav),
  itemIcon: "grid h-4 w-4 place-items-center coarray-ws-text-muted",
  itemLabel: "min-w-0 flex-1 truncate",
  note: "rounded-[4px] border coarray-ws-border coarray-ws-surface p-3",
  noteBody: cx("mt-2", workspaceClassTokens.type.chrome, workspaceClassTokens.text.muted),
  noteHeader: cx("flex items-center gap-2", workspaceClassTokens.type.caption, workspaceClassTokens.text.faint),
  shell: "hidden min-h-full border-r coarray-ws-bg-raised px-3 py-5 lg:block",
  subtitle: cx("truncate", workspaceClassTokens.type.caption, workspaceClassTokens.text.faint),
  subItem: cx("ml-7 flex h-8 items-center gap-2 px-3 text-left transition", workspaceClassTokens.radius.control, workspaceClassTokens.type.chrome, workspaceClassTokens.effect.hoverNav),
  subItemIcon: "grid h-3.5 w-3.5 place-items-center coarray-ws-text-faint",
  title: cx("truncate font-semibold", workspaceClassTokens.type.control, workspaceClassTokens.text.ink),
};

export const workspaceDialogClassNames = {
  body: "min-h-0 overflow-y-auto px-6 py-5",
  card: "flex max-h-[calc(100dvh-32px)] w-full max-w-[640px] flex-col overflow-hidden rounded-[8px] border coarray-ws-border coarray-ws-surface coarray-ws-shadow",
  closeButton: "grid h-8 w-8 shrink-0 place-items-center rounded-[4px] coarray-ws-text-muted transition coarray-ws-hover-nav ",
  description: "mt-2 text-[13px] leading-5 coarray-ws-text-muted",
  field: "grid gap-2",
  fieldLabel: "text-[13px] leading-4 coarray-ws-text-muted",
  footer: "flex justify-end gap-2 border-t coarray-ws-border coarray-ws-bg-raised px-6 py-4",
  header: "flex items-start justify-between gap-4 border-b coarray-ws-border px-6 py-5",
  headerText: "min-w-0",
  input: "h-10 w-full rounded-[4px] border coarray-ws-border-strong coarray-ws-surface px-3 text-[14px] leading-5 coarray-ws-text-ink outline-none transition coarray-ws-placeholder-faint  coarray-ws-focus",
  notice: "rounded-[4px] border coarray-ws-border coarray-ws-bg-page px-3 py-2 text-[13px] leading-5 coarray-ws-text-muted",
  overlay: "fixed inset-0 z-50 grid place-items-center coarray-ws-overlay p-4",
  selectChevron: "h-4 w-4 shrink-0 coarray-ws-text-faint",
  selectDropdown: "absolute left-0 right-0 top-[calc(100%+8px)] z-[70] overflow-hidden rounded-[4px] border coarray-ws-border coarray-ws-surface p-1 coarray-ws-shadow-soft",
  selectLabel: "min-w-0 flex-1 truncate",
  selectOption: "flex min-h-9 w-full items-center gap-2 rounded-[4px] px-3 text-left text-[13px] leading-5 coarray-ws-text-ink transition coarray-ws-hover-nav",
  selectOptionAction: "border-t coarray-ws-border coarray-ws-text-info",
  selectShell: "flex h-10 w-full items-center gap-2 rounded-[4px] border coarray-ws-border-strong coarray-ws-surface px-3 text-left text-[14px] leading-5 coarray-ws-text-ink",
  selectWrap: "relative",
  stack: "grid gap-4",
  templateCard: "min-h-[116px] rounded-[4px] border p-4 text-left transition coarray-ws-hover-border-ink",
  templateDescription: cx("mt-2 max-w-[232px]", workspaceClassTokens.type.chrome, workspaceClassTokens.text.muted),
  templateGrid: "grid gap-3 md:grid-cols-2",
  templateIcon: "mb-3",
  templateShell: "grid gap-3",
  templateTitle: cx("font-medium", workspaceClassTokens.type.control, workspaceClassTokens.text.ink),
  title: cx("font-medium", workspaceClassTokens.type.sectionTitle, workspaceClassTokens.text.ink),
};

export const workspaceTableEntityToneStyles: Record<WorkspaceEntityTone, CSSProperties> = {
  accent: { background: workspacePalette.toneAccentStrongBg, color: workspacePalette.ink },
  default: { background: workspacePalette.toneDefaultStrongBg, color: workspacePalette.inkMuted },
  info: { background: workspacePalette.toneInfoBg, color: workspacePalette.info },
  success: { background: workspacePalette.toneSuccessBg, color: workspacePalette.success },
};

export const workspaceTableInitialsToneStyles: Record<WorkspaceEntityTone, CSSProperties> = {
  accent: { background: workspacePalette.ink, color: workspacePalette.white },
  default: { background: workspacePalette.inkMuted, color: workspacePalette.white },
  info: { background: workspacePalette.info, color: workspacePalette.white },
  success: { background: workspacePalette.success, color: workspacePalette.white },
};

export function workspaceTableFilterTabStyle(active: boolean): CSSProperties {
  return {
    background: "transparent",
    boxShadow: active ? `inset 0 -2px 0 ${workspacePalette.ink}` : undefined,
    color: active ? workspacePalette.ink : workspacePalette.inkMuted,
    fontWeight: active ? 500 : undefined,
  };
}

export function workspaceTableFilterCountStyle(active: boolean): CSSProperties {
  return {
    color: active ? workspacePalette.ink : workspacePalette.inkFaint,
  };
}

export function workspaceTableFilterButtonStyle(active: boolean): CSSProperties {
  return {
    background: active ? workspacePalette.surface : "transparent",
    boxShadow: active ? workspacePalette.activeShadow : "none",
    color: active ? workspacePalette.ink : workspacePalette.inkMuted,
  };
}

export function workspaceTableFilterButtonCountStyle(active: boolean): CSSProperties {
  return {
    color: active ? workspacePalette.inkMuted : workspacePalette.inkFaint,
  };
}

export function workspaceTableRowStyle(args: {
  selected?: boolean;
  style?: CSSProperties;
}): CSSProperties {
  return {
    background: args.selected ? workspacePalette.selected : undefined,
    ...args.style,
  };
}

export function workspaceTableCellStyle(args: {
  selectedAccent?: boolean;
  style?: CSSProperties;
}): CSSProperties {
  return {
    boxShadow: args.selectedAccent ? `inset 3px 0 0 ${workspacePalette.ink}` : undefined,
    ...args.style,
  };
}

export function workspaceTableColumnStyle(width?: string): CSSProperties | undefined {
  return width ? { width } : undefined;
}

export function workspaceTableRootStyle(minWidth: string): CSSProperties {
  return { minWidth };
}

export function workspaceSidebarItemStyle(active?: boolean): CSSProperties {
  return {
    background: active ? workspacePalette.navActive : undefined,
    color: active ? workspacePalette.ink : workspacePalette.inkMuted,
    fontWeight: active ? 500 : undefined,
  };
}

export function workspaceTemplateCardStyle(active?: boolean): CSSProperties {
  return {
    background: active ? workspacePalette.selected : workspacePalette.surface,
    borderColor: active ? workspacePalette.ink : workspacePalette.line,
    boxShadow: active ? `inset 0 0 0 1px ${workspacePalette.ink}` : undefined,
  };
}

export function workspaceToneStyle(tone: WorkspaceTone, style?: CSSProperties): CSSProperties {
  const colors = toneStyles[tone];
  return {
    background: colors.background,
    borderColor: colors.border,
    color: colors.color,
    ...style,
  };
}

export function workspaceStatusDotStyle(tone: WorkspaceTone, dotColor?: string): CSSProperties {
  return { background: dotColor ?? toneStyles[tone].dot };
}

export function workspaceActionButtonStyle(args: {
  style?: CSSProperties;
  variant: WorkspaceActionButtonVariant;
}): CSSProperties {
  return {
    ...workspaceActionButtonVariantStyles[args.variant],
    ...args.style,
  };
}

export function workspaceMenuSurfaceStyle(): CSSProperties {
  return {
    background: workspacePalette.surface,
    borderColor: workspacePalette.line,
    boxShadow: workspacePalette.shadowSoft,
  };
}
