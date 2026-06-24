"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Plus,
  X,
} from "lucide-react";
import { PathwaiButton, PathwaiFrame } from "@/components/pathwai";
import { PortalDesignSystemScope } from "@/components/portal-design-system";
import type {
  BfnPortfolioWidgetRenderEntry,
  ContactRenderEntry,
  DocumentsRenderEntry,
  FounderIdentityRenderEntry,
  FounderSnapshotRenderEntry,
  IntroVideoRenderEntry,
  LatestActivityRenderEntry,
  MetricStripRenderEntry,
  OpenToRenderEntry,
  PortfolioRenderModel,
  ProgramGoalsRenderEntry,
  VentureWebsiteRenderEntry,
  VentureSummaryRenderEntry,
} from "@/lib/accelerator/portfolio";
import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { AcceleratorWidgetSet } from "@/lib/accelerator/productization";
import type { AcceleratorPortfolioWorkspaceRouteKey } from "@/lib/accelerator/portfolio/module-behavior";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema-core";
import {
  isPortfolioHalfSpanMobileWidget,
  resolvePortfolioMasonryShellLayout,
  type PortfolioMasonryShellLayout,
} from "@/lib/accelerator/portfolio/module-registry";
import {
  listRuntimePortfolioComposerWidgetIds,
  listRuntimePortfolioMobileWidgetIds,
} from "@/lib/accelerator/portfolio/runtime-widget-set";
import type { PortalControllerContext } from "@/lib/controller/types";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { WidgetSurfaceRenderer } from "../portfolio/WidgetSurfaceRenderer";
import { useAcceleratorPortalSkin } from "./accelerator-portal-skin";
import {
  buildAcceleratorPortfolioWorkspaceRegistry,
  resolveAcceleratorPortfolioWidgetOpenContract,
} from "./accelerator-portfolio-workspace-registry";
import { AcceleratorEditorialFounderProfileReferenceSurface } from "./AcceleratorEditorialFounderProfileReferenceSurface";
import { AcceleratorEditorialWidgetPicker } from "./AcceleratorEditorialWidgetPicker";
import { FounderWorkspaceTopNav } from "./FounderWorkspaceTopNav";
import { WidgetLibraryDemoChatAssistant } from "./WidgetLibraryDemoChatAssistant";
import { WidgetLibraryDemoDocumentsRail } from "./WidgetLibraryDemoDocumentsRail";
import { GenericFounderUtilityRail } from "./GenericFounderUtilityRail";
import type { BfnComposerWidgetId } from "./bfn-widget-metadata";
import {
  readDefaultBfnComposerLayout,
  type BfnComposerLayout,
} from "./bfn-composer-layout";
import { usePortalControllerDispatch } from "./usePortalControllerDispatch";

function findWidget<T extends BfnPortfolioWidgetRenderEntry["id"]>(
  widgets: readonly BfnPortfolioWidgetRenderEntry[],
  id: T,
) {
  return widgets.find((widget): widget is Extract<BfnPortfolioWidgetRenderEntry, { id: T }> => widget.id === id) ?? null;
}

const LIGHT_PAGE = "var(--surface-page-ground)";
const LIGHT_CARD = "var(--surface-card-white)";
const RAIL_TEXT = "var(--surface-page-ground)";
const MOTION_TRANSITION = { duration: 0.2, ease: "easeOut" } as const;
const COMPOSER_ADD_BUTTON_CLASS = "w-full rounded-[10px] border border-dashed border-[var(--divider-strong)] bg-transparent py-3 text-sm font-medium text-[var(--ink-500)] transition-all hover:border-[var(--ink-300)] hover:bg-[var(--bg-soft)] hover:text-[var(--ink-900)]";

type PortalThemeStyles = CSSProperties & Record<`--${string}`, string | number>;

function buildPortalThemeStyles(): PortalThemeStyles {
  return {
    "--font-mona-sans": "var(--font-sans)",
    "--font-mona-sans-mono": "var(--font-mono)",
  } as PortalThemeStyles;
}

type ComposerViewMode = "edit" | "preview";
type ComposerPreviewMode = "full" | "docs";
type LocalComposerWidgetSetInput = string | AcceleratorWidgetSet;
type LocalComposerLayoutState = {
  widgetSet: LocalComposerWidgetSetInput;
  left: BfnComposerWidgetId[];
  right: BfnComposerWidgetId[];
};
type PortalFocusView = "profile" | AcceleratorPortfolioWorkspaceRouteKey;

function createLocalComposerLayoutState(widgetSet: LocalComposerWidgetSetInput): LocalComposerLayoutState {
  const layout = readDefaultBfnComposerLayout(widgetSet);
  return {
    widgetSet,
    left: [...layout.left],
    right: [...layout.right],
  };
}

function resolveLocalComposerLayoutState(
  localState: LocalComposerLayoutState,
  widgetSet: LocalComposerWidgetSetInput,
  defaultLayout: ReturnType<typeof readDefaultBfnComposerLayout>,
): LocalComposerLayoutState {
  if (localState.widgetSet === widgetSet) {
    return localState;
  }

  return {
    widgetSet,
    left: [...defaultLayout.left],
    right: [...defaultLayout.right],
  };
}

export function AcceleratorEditorialPortfolioDesign({
  dataPack,
  model,
  presentation,
  bodyFont: _bodyFont,
  profileHref,
  directoryHref,
  directoryWorkspaceContent,
  initialPortalFocusView = "profile",
  tenantSlug,
  controllerContext,
  previewMode = false,
  composerMode = false,
  composerLayout,
  onComposerLayoutChange,
  resolvedWidgetSet,
}: {
  dataPack: AcceleratorDataPack;
  model: PortfolioRenderModel<BfnPortfolioWidgetRenderEntry>;
  presentation: AcceleratorPresentation;
  bodyFont?: string;
  profileHref?: string;
  directoryHref?: string;
  directoryWorkspaceContent?: ReactNode | null;
  initialPortalFocusView?: PortalFocusView;
  tenantSlug?: string | null;
  tenantLabel?: string | null;
  controllerContext?: PortalControllerContext | null;
  previewMode?: boolean;
  composerMode?: boolean;
  composerLayout?: BfnComposerLayout;
  onComposerLayoutChange?: (layout: BfnComposerLayout) => void;
  resolvedWidgetSet?: AcceleratorWidgetSet | null;
}) {
  void _bodyFont;
  const [focusedWidgetId, setFocusedWidgetId] = useState<BfnPortfolioWidgetRenderEntry["id"] | null>(null);
  const [portalFocusView, setPortalFocusView] = useState<PortalFocusView>(initialPortalFocusView);
  const [isLive, setIsLive] = useState(true);
  const [composerViewMode, setComposerViewMode] = useState<ComposerViewMode>("edit");
  const [composerPreviewMode, setComposerPreviewMode] = useState<ComposerPreviewMode>("full");
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const drilldownDialogRef = useRef<HTMLDivElement | null>(null);
  const drilldownHeadingRef = useRef<HTMLDivElement | null>(null);
  const lastDrilldownTriggerRef = useRef<HTMLElement | null>(null);
  const widgetSet = resolvedWidgetSet ?? model.layoutId;
  const defaultComposerLayout = useMemo(
    () => readDefaultBfnComposerLayout(widgetSet),
    [widgetSet],
  );
  const [localComposerLayout, setLocalComposerLayout] = useState<LocalComposerLayoutState>(
    () => createLocalComposerLayoutState(widgetSet),
  );
  const [isWidgetPickerOpen, setIsWidgetPickerOpen] = useState(false);
  const [widgetPickerColumn, setWidgetPickerColumn] = useState<"left" | "right" | null>(null);
  const {
    brandLogoAlt,
    brandLogoSrc,
    brandName,
    portalCssVariables,
    portalDesignSystem,
    portalSurfaceValues,
    theme,
  } = useAcceleratorPortalSkin();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const isComposerPreview = composerMode && composerViewMode === "preview";
  const isPreviewSurface = previewMode || isComposerPreview;
  const effectiveLocalComposerLayout = useMemo(
    () => resolveLocalComposerLayoutState(localComposerLayout, widgetSet, defaultComposerLayout),
    [defaultComposerLayout, localComposerLayout, widgetSet],
  );
  const leftColumnWidgetIds = composerLayout?.left ?? effectiveLocalComposerLayout.left;
  const rightColumnWidgetIds = composerLayout?.right ?? effectiveLocalComposerLayout.right;

  const founderIdentity = useMemo(
    () => findWidget(model.widgets, "founder_identity") as FounderIdentityRenderEntry | null,
    [model.widgets],
  );
  const founderName = useMemo(
    () => founderIdentity?.defaultState.founderName?.trim() || dataPack.founder.name?.trim() || "Founder",
    [dataPack.founder.name, founderIdentity?.defaultState.founderName],
  );
  const metricStrip = useMemo(
    () => findWidget(model.widgets, "metric_strip") as MetricStripRenderEntry | null,
    [model.widgets],
  );
  const founderSnapshot = useMemo(
    () => findWidget(model.widgets, "founder_snapshot") as FounderSnapshotRenderEntry | null,
    [model.widgets],
  );
  const ventureSummary = useMemo(
    () => findWidget(model.widgets, "venture_summary") as VentureSummaryRenderEntry | null,
    [model.widgets],
  );
  const programGoals = useMemo(
    () => findWidget(model.widgets, "program_goals") as ProgramGoalsRenderEntry | null,
    [model.widgets],
  );
  const openTo = useMemo(
    () => findWidget(model.widgets, "open_to") as OpenToRenderEntry | null,
    [model.widgets],
  );
  const latestActivity = useMemo(
    () => findWidget(model.widgets, "latest_activity") as LatestActivityRenderEntry | null,
    [model.widgets],
  );
  const contact = useMemo(
    () => findWidget(model.widgets, "contact") as ContactRenderEntry | null,
    [model.widgets],
  );
  const ventureWebsite = useMemo(
    () => findWidget(model.widgets, "venture_website") as VentureWebsiteRenderEntry | null,
    [model.widgets],
  );
  const documents = useMemo(
    () => findWidget(model.widgets, "documents") as DocumentsRenderEntry | null,
    [model.widgets],
  );
  const introVideo = useMemo(
    () => findWidget(model.widgets, "intro_video") as IntroVideoRenderEntry | null,
    [model.widgets],
  );
  const showDocumentsPreviewWorkspace = composerMode && isComposerPreview && composerPreviewMode === "docs" && Boolean(documents);
  const showUtilityRail = composerMode && !isPreviewSurface;
  const showComposerEditChrome = composerMode && !isPreviewSurface;
  const canOpenAssistant = !composerMode && (controllerContext?.assistantAllowed ?? true);
  const focusedWidget = useMemo(
    () => model.widgets.find((widget) => widget.id === focusedWidgetId) ?? null,
    [focusedWidgetId, model.widgets],
  );
  const composerWidgetMap = useMemo<Partial<Record<BfnComposerWidgetId, BfnPortfolioWidgetRenderEntry | null>>>(
    () => ({
      contact,
      founder_snapshot: founderSnapshot,
      documents,
      intro_video: introVideo,
      metric_strip: metricStrip,
      open_to: openTo,
      program_goals: programGoals,
      venture_website: ventureWebsite,
      venture_summary: ventureSummary,
    }),
    [contact, documents, founderSnapshot, introVideo, metricStrip, openTo, programGoals, ventureSummary, ventureWebsite],
  );
  const availableComposerWidgetIds = useMemo(() => {
    const placed = new Set([...leftColumnWidgetIds, ...rightColumnWidgetIds]);
    return listRuntimePortfolioComposerWidgetIds(widgetSet)
      .filter((widgetId) => !placed.has(widgetId));
  }, [leftColumnWidgetIds, rightColumnWidgetIds, widgetSet]);
  const locationLabel = "lvh.me:3000/widget-library-demo";
  const savedAtLabel = useMemo(
    () => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date()),
    [],
  );

  useEffect(() => {
    if (!focusedWidget) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      drilldownHeadingRef.current?.focus();
    }, 0);
    const focusableSelector = [
      "a[href]",
      "button:not([disabled])",
      "input:not([disabled])",
      "select:not([disabled])",
      "textarea:not([disabled])",
      "[tabindex]:not([tabindex='-1'])",
    ].join(",");

    const handleDialogKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setFocusedWidgetId(null);
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const dialog = drilldownDialogRef.current;
      if (!dialog) {
        return;
      }

      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector))
        .filter((element) => element.offsetParent !== null || element === document.activeElement);
      if (focusable.length === 0) {
        event.preventDefault();
        drilldownHeadingRef.current?.focus();
        return;
      }

      const heading = drilldownHeadingRef.current;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (document.activeElement === heading) {
        event.preventDefault();
        if (event.shiftKey) {
          last.focus();
        } else {
          first.focus();
        }
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleDialogKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleDialogKeyDown);
      document.body.style.overflow = previousOverflow;
      lastDrilldownTriggerRef.current?.focus();
      lastDrilldownTriggerRef.current = null;
    };
  }, [focusedWidget]);

  const closeWorkspaceRoute = () => {
    setIsAssistantOpen(false);
    setPortalFocusView("profile");
  };

  const closeFocusedWidget = () => {
    setFocusedWidgetId(null);
  };

  const workspaceRoutes = useMemo(() => (
    buildAcceleratorPortfolioWorkspaceRegistry({
      contact,
      controllerContext,
      dataPack,
      directoryWorkspaceContent,
      documents,
      founderIdentity,
      founderSnapshot,
      introVideo,
      latestActivity,
      metricStrip,
      model,
      presentation,
      programGoals,
      resolvedWidgetSet,
      ventureSummary,
      ventureWebsite,
    })
  ), [
    contact,
    controllerContext,
    dataPack,
    directoryWorkspaceContent,
    documents,
    founderIdentity,
    founderSnapshot,
    introVideo,
    latestActivity,
    metricStrip,
    model,
    presentation,
    programGoals,
    resolvedWidgetSet,
    ventureSummary,
    ventureWebsite,
  ]);
  const activeWorkspaceRoute = portalFocusView === "profile"
    ? null
    : workspaceRoutes[portalFocusView];
  const founderWorkspaceActiveView = portalFocusView === "directory_workspace"
    ? "directory"
    : "profile";
  const ventureWorkspaceEnabled = !composerMode && workspaceRoutes.venture_workspace.enabled;
  const documentsWorkspaceEnabled = !composerMode && workspaceRoutes.documents_workspace.enabled;

  const openWidgetSurface = (widgetId: PortfolioWidgetId) => {
    const openContract = resolveAcceleratorPortfolioWidgetOpenContract(widgetId);
    if (openContract.openBehavior === "none") {
      return;
    }

    if (openContract.openBehavior === "workspace" && openContract.workspaceRoute) {
      const targetRoute = workspaceRoutes[openContract.workspaceRoute];
      if (!targetRoute?.enabled || composerMode) {
        return;
      }

      setFocusedWidgetId(null);
      setIsAssistantOpen(false);
      setPortalFocusView(openContract.workspaceRoute);

      if (targetRoute.interaction) {
        void dispatchInteraction({
          interaction: targetRoute.interaction,
          payload: targetRoute.buildInteractionPayload(),
        });
      }
      return;
    }

    const drilldownWidget = model.widgets.find((widget) => widget.id === widgetId) ?? null;
    if (!drilldownWidget) {
      return;
    }

    setIsAssistantOpen(false);
    setFocusedWidgetId(drilldownWidget.id);
    if (openContract.interaction) {
      void dispatchInteraction({
        interaction: openContract.interaction,
        payload: { widgetId },
      });
    }
  };

  const openWidgetSurfaceFromTrigger = (widgetId: PortfolioWidgetId, trigger: HTMLElement | null) => {
    lastDrilldownTriggerRef.current = trigger;
    openWidgetSurface(widgetId);
  };

  const masonryLayout = useMemo<PortfolioMasonryShellLayout>(() => resolvePortfolioMasonryShellLayout({
    leftColumnWidgetIds,
    rightColumnWidgetIds,
  }), [leftColumnWidgetIds, rightColumnWidgetIds]);
  const placedComposerWidgetIds = useMemo(() => {
    const seen = new Set<BfnComposerWidgetId>();
    return [...leftColumnWidgetIds, ...rightColumnWidgetIds].filter((widgetId) => {
      if (seen.has(widgetId)) return false;
      seen.add(widgetId);
      return true;
    });
  }, [leftColumnWidgetIds, rightColumnWidgetIds]);
  const mobileOrderedWidgetIds = useMemo(() => {
    const ordered = listRuntimePortfolioMobileWidgetIds(widgetSet, placedComposerWidgetIds);
    const seen = new Set(ordered);
    return [
      ...ordered,
      ...placedComposerWidgetIds.filter((widgetId) => !seen.has(widgetId)),
    ];
  }, [placedComposerWidgetIds, widgetSet]);

  const readComposerWidgetColumn = (widgetId: BfnComposerWidgetId) =>
    leftColumnWidgetIds.includes(widgetId) ? "left" : "right";

  const removeComposerWidget = (widgetId: BfnComposerWidgetId, column: "left" | "right") => {
    if (column === "left") {
      const nextLeft = leftColumnWidgetIds.filter((item) => item !== widgetId);
      if (!composerLayout) {
        setLocalComposerLayout((current) => ({
          widgetSet,
          left: nextLeft,
          right: current.widgetSet === widgetSet ? current.right : [...defaultComposerLayout.right],
        }));
      }
      onComposerLayoutChange?.({
        left: nextLeft,
        right: rightColumnWidgetIds,
      });
      return;
    }

    const nextRight = rightColumnWidgetIds.filter((item) => item !== widgetId);
    if (!composerLayout) {
      setLocalComposerLayout((current) => ({
        widgetSet,
        left: current.widgetSet === widgetSet ? current.left : [...defaultComposerLayout.left],
        right: nextRight,
      }));
    }
    onComposerLayoutChange?.({
      left: leftColumnWidgetIds,
      right: nextRight,
    });
  };

  const handleAddComposerWidget = (widgetId: BfnComposerWidgetId, column?: "left" | "right") => {
    const targetColumn = column ?? widgetPickerColumn ?? "left";

    if (targetColumn === "left") {
      const nextLeft = [...leftColumnWidgetIds, widgetId];
      if (!composerLayout) {
        setLocalComposerLayout((current) => ({
          widgetSet,
          left: nextLeft,
          right: current.widgetSet === widgetSet ? current.right : [...defaultComposerLayout.right],
        }));
      }
      onComposerLayoutChange?.({
        left: nextLeft,
        right: rightColumnWidgetIds,
      });
    } else {
      const nextRight = [...rightColumnWidgetIds, widgetId];
      if (!composerLayout) {
        setLocalComposerLayout((current) => ({
          widgetSet,
          left: current.widgetSet === widgetSet ? current.left : [...defaultComposerLayout.left],
          right: nextRight,
        }));
      }
      onComposerLayoutChange?.({
        left: leftColumnWidgetIds,
        right: nextRight,
      });
    }

    setIsWidgetPickerOpen(false);
    setWidgetPickerColumn(null);
  };

  const openWidgetPicker = (column?: "left" | "right") => {
    setWidgetPickerColumn(column ?? null);
    setIsWidgetPickerOpen(true);
  };

  const widgetAction = (
    widgetId: BfnPortfolioWidgetRenderEntry["id"],
    removableColumn?: "left" | "right",
  ) => {
    if (composerMode && isPreviewSurface) return null;
    const supportsExpandedSurface = resolveAcceleratorPortfolioWidgetOpenContract(widgetId).supportsExpandedSurface;

    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        {supportsExpandedSurface ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              openWidgetSurfaceFromTrigger(widgetId, event.currentTarget);
            }}
            className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] transition"
            style={{
              border: `1px solid ${theme.border.subtle}`,
              background: theme.palette.surface,
              color: theme.palette.textMuted,
            }}
            aria-label="Open widget"
          >
            <ArrowUpRight size={14} />
          </button>
        ) : null}

        {showComposerEditChrome && removableColumn ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              removeComposerWidget(widgetId as BfnComposerWidgetId, removableColumn);
            }}
            className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] transition"
            style={{
              border: `1px solid ${theme.border.subtle}`,
              background: theme.palette.surfaceSoft,
              color: theme.palette.textMuted,
            }}
            aria-label="Remove widget"
          >
            <X size={14} />
          </button>
        ) : null}
      </div>
    );
  };

  const renderDashboardWidget = (
    widget: BfnPortfolioWidgetRenderEntry | null,
    className?: string,
    removableColumn?: "left" | "right",
  ) => {
    if (!widget) return null;

    const openContract = resolveAcceleratorPortfolioWidgetOpenContract(widget.id);
    const opensNestedWorkspace = (
      openContract.openBehavior === "workspace"
      && Boolean(openContract.workspaceRoute)
      && Boolean(openContract.workspaceRoute && workspaceRoutes[openContract.workspaceRoute].enabled)
    );
    const interactiveProps = opensNestedWorkspace
      ? {
          role: "button" as const,
          tabIndex: 0,
          onClick: (event: ReactMouseEvent<HTMLDivElement>) => {
            openWidgetSurfaceFromTrigger(widget.id, event.currentTarget);
          },
          onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openWidgetSurfaceFromTrigger(widget.id, event.currentTarget);
            }
          },
        }
      : {};

    return (
      <motion.div
        layout
        key={widget.id}
        {...interactiveProps}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={MOTION_TRANSITION}
        className={className ? `${className} h-full min-w-0` : "h-full min-w-0"}
        style={opensNestedWorkspace ? { cursor: "pointer" } : undefined}
      >
        <div className="h-full min-w-0 transition duration-200 hover:-translate-y-0.5">
          <WidgetSurfaceRenderer
            widget={widget}
            surface="default"
            controllerContext={controllerContext}
            isPreviewSurface={isPreviewSurface}
            actions={widgetAction(widget.id, removableColumn)}
          />
        </div>
      </motion.div>
    );
  };

  const renderComposerColumnWidget = (widgetId: BfnComposerWidgetId, column: "left" | "right") =>
    renderDashboardWidget(composerWidgetMap[widgetId] ?? null, undefined, column);

  const renderMobilePhoneWidget = (widgetId: BfnComposerWidgetId) =>
    renderDashboardWidget(
      composerWidgetMap[widgetId] ?? null,
      isPortfolioHalfSpanMobileWidget(widgetId) ? undefined : "col-span-2",
      readComposerWidgetColumn(widgetId),
    );
  const utilityRail = showUtilityRail ? (
    <motion.aside
      key="utility-rail"
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16 }}
      transition={MOTION_TRANSITION}
      className="mt-6 hidden lg:mt-0 lg:block lg:h-fit lg:self-start lg:sticky lg:top-24"
    >
      <div className="mx-auto w-full max-w-none px-0 pb-4 sm:max-w-[440px] lg:ml-auto lg:w-[420px] lg:max-w-[420px]">
        <WidgetLibraryDemoChatAssistant
          founderName={founderIdentity?.defaultState.founderName ?? "this founder"}
          startupName={ventureSummary?.defaultState.title ?? presentation.title ?? "this startup"}
          assistantTenantLabel={dataPack.branding.tenantName ?? brandName}
          readinessScore={presentation.readinessScore}
          controllerContext={controllerContext}
        />
      </div>
    </motion.aside>
  ) : null;

  return (
    <PortalDesignSystemScope
      as="main"
      designSystem={portalDesignSystem}
      cssVariables={portalCssVariables}
      className="relative min-h-screen overflow-x-clip"
      style={{
        ...T.page,
        ...buildPortalThemeStyles(),
        fontFamily: "var(--font-inter)",
        background: LIGHT_PAGE,
        color: theme.palette.text,
      }}
    >
      {composerMode ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
          style={{
            background: "var(--surface-powder-surface)",
            borderBottom: `1px solid ${theme.border.subtle}`,
          }}
        />
      ) : null}

      {composerMode ? (
        <div className="relative z-[1] mx-auto w-full px-3 pb-6 pt-6 sm:px-5 sm:pb-8 sm:pt-8 lg:px-8 lg:pt-10 xl:px-10 2xl:px-12">
          <div
            className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"
            style={{
              padding: `${portalSurfaceValues.padding.compactCard}px ${portalSurfaceValues.padding.mediumCard}px`,
              borderRadius: portalSurfaceValues.radius.pageShell,
              border: `1px solid ${theme.border.subtle}`,
              background: LIGHT_CARD,
              boxShadow: "var(--shadow-subtle-2)",
            }}
          >
            <div className="min-w-0">
              {brandLogoSrc ? (
                <img
                  src={brandLogoSrc}
                  alt={brandLogoAlt}
                  className="h-auto w-[170px] sm:w-[210px]"
                />
              ) : (
                <div className="text-[18px] font-semibold tracking-[0] text-[var(--ink-900)] sm:text-[22px]">
                  {brandName}
                </div>
              )}
              <div className="text-[10px] uppercase tracking-[0.08em] text-[var(--ink-400)]">
                Widget composer
              </div>
            </div>

            <motion.div layout className="flex w-full flex-col items-start gap-2 lg:w-auto lg:items-end">
              <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.08em] text-[var(--ink-400)]">
                {!isPreviewSurface ? <span>Saved {savedAtLabel}</span> : null}
                <span className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--bg-pill)] px-2.5 py-1 text-[var(--ink-500)]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${isLive && !isPreviewSurface ? "bg-[var(--success)]" : "bg-[var(--ink-400)]"}`}
                  />
                  {isPreviewSurface ? "Preview" : isLive ? "Live" : "Paused"}
                </span>
                {!isPreviewSurface ? (
                  <span className="hidden max-w-[220px] truncate text-[var(--ink-400)] md:inline">
                    {locationLabel}
                  </span>
                ) : null}
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:justify-end">
                {!isPreviewSurface ? (
                  <div className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[var(--bg-pill)] px-3">
                    <span className="text-[10px] uppercase tracking-[0.08em] text-[var(--ink-500)]">
                      Publish
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsLive((current) => !current)}
                      role="switch"
                      aria-checked={isLive}
                      aria-label="Toggle portal publish status"
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        isLive ? "bg-[var(--success)]" : "bg-white/60"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          isLive ? "translate-x-5" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>
                ) : null}

                <div className="inline-flex h-10 items-center rounded-[10px] bg-[var(--bg-pill)] p-1">
                  <button
                    type="button"
                    onClick={() => setComposerViewMode("edit")}
                    aria-pressed={composerViewMode === "edit"}
                    className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition ${
                      composerViewMode === "edit"
                        ? "bg-[var(--ink-900)] text-white"
                        : "text-[var(--ink-500)] hover:text-[var(--ink-900)]"
                    }`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerViewMode("preview")}
                    aria-pressed={composerViewMode === "preview"}
                    className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition ${
                      composerViewMode === "preview"
                        ? "bg-[var(--ink-900)] text-white"
                        : "text-[var(--ink-500)] hover:text-[var(--ink-900)]"
                    }`}
                  >
                    Preview
                  </button>
                </div>

                {isComposerPreview ? (
                  <div className="inline-flex h-10 items-center rounded-[10px] bg-[var(--bg-pill)] p-1">
                    <button
                      type="button"
                      onClick={() => setComposerPreviewMode("full")}
                      aria-pressed={composerPreviewMode === "full"}
                      className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition ${
                        composerPreviewMode === "full"
                          ? "bg-[var(--ink-900)] text-white"
                          : "text-[var(--ink-500)] hover:text-[var(--ink-900)]"
                      }`}
                    >
                      Full
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerPreviewMode("docs")}
                      aria-pressed={composerPreviewMode === "docs"}
                      className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition ${
                        composerPreviewMode === "docs"
                          ? "bg-[var(--ink-900)] text-white"
                          : "text-[var(--ink-500)] hover:text-[var(--ink-900)]"
                      }`}
                    >
                      Docs
                    </button>
                  </div>
                ) : null}

                {showComposerEditChrome ? (
                  <button
                    type="button"
                    onClick={() => openWidgetPicker()}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[var(--bg-pill)] px-3 text-sm font-medium text-[var(--ink-900)] transition hover:bg-[var(--bg-soft)]"
                    aria-label="Add widget"
                  >
                    <Plus size={18} />
                    Add
                  </button>
                ) : null}
              </div>
            </motion.div>
          </div>

          <motion.div
            layout
            className={showUtilityRail ? "mt-4 grid gap-6 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] lg:items-start lg:gap-8 xl:gap-10" : "mt-4 lg:mt-6"}
          >
            <motion.div layout className="min-w-0">
              <div className="w-full">
                {showDocumentsPreviewWorkspace && documents ? (
                  <motion.section layout>
                    <WidgetLibraryDemoDocumentsRail
                      key={documents.defaultState.items
                        .map((item) => `${item.label}:${item.href ?? ""}:${item.description ?? ""}:${item.kind}`)
                        .join("|")}
                      widget={documents}
                      controllerContext={controllerContext}
                      layout="workspace"
                    />
                  </motion.section>
                ) : (
                  <>
                    <motion.section layout className="grid grid-cols-2 items-start gap-3 lg:hidden">
                      {renderDashboardWidget(founderIdentity, "col-span-2")}

                      <AnimatePresence initial={false}>
                        {mobileOrderedWidgetIds.map((widgetId) =>
                          renderMobilePhoneWidget(widgetId),
                        )}
                      </AnimatePresence>

                      {showComposerEditChrome ? (
                        <motion.div layout className="flex min-w-0 flex-col gap-3">
                          <button
                            type="button"
                            onClick={() => openWidgetPicker("left")}
                            className={COMPOSER_ADD_BUTTON_CLASS}
                          >
                            + Add left
                          </button>
                        </motion.div>
                      ) : null}

                      {showComposerEditChrome ? (
                        <motion.div layout className="flex min-w-0 flex-col gap-3">
                          <button
                            type="button"
                            onClick={() => openWidgetPicker("right")}
                            className={COMPOSER_ADD_BUTTON_CLASS}
                          >
                            + Add right
                          </button>
                        </motion.div>
                      ) : null}

                    </motion.section>

                    <motion.section layout className="hidden gap-4 sm:gap-6 lg:grid xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
                      {renderDashboardWidget(founderIdentity, "lg:col-span-2")}
                      {masonryLayout.fullWidth.map(({ ownerColumn, widgetId }) => (
                        renderDashboardWidget(composerWidgetMap[widgetId] ?? null, "lg:col-span-2", ownerColumn)
                      ))}

                      <motion.div layout className="flex min-w-0 flex-col gap-4 sm:gap-6">
                        <AnimatePresence initial={false}>
                          {masonryLayout.columns.left.map((widgetId) =>
                            renderComposerColumnWidget(widgetId, "left"),
                          )}
                        </AnimatePresence>

                        {showComposerEditChrome ? (
                          <button
                            type="button"
                            onClick={() => openWidgetPicker("left")}
                            className={COMPOSER_ADD_BUTTON_CLASS}
                          >
                            + Add Widget
                          </button>
                        ) : null}
                      </motion.div>

                      <motion.div layout className="flex min-w-0 flex-col gap-4 sm:gap-6">
                        <AnimatePresence initial={false}>
                          {masonryLayout.columns.right.map((widgetId) =>
                            renderComposerColumnWidget(widgetId, "right"),
                          )}
                        </AnimatePresence>

                        {showComposerEditChrome ? (
                          <button
                            type="button"
                            onClick={() => openWidgetPicker("right")}
                            className={COMPOSER_ADD_BUTTON_CLASS}
                          >
                            + Add Widget
                          </button>
                        ) : null}
                      </motion.div>
                    </motion.section>
                  </>
                )}
              </div>
            </motion.div>

            <AnimatePresence initial={false}>{utilityRail}</AnimatePresence>
          </motion.div>
        </div>
      ) : (
        <>
          {!composerMode && (profileHref || directoryHref) ? (
            <FounderWorkspaceTopNav
              activeView={activeWorkspaceRoute?.enabled ? founderWorkspaceActiveView : "profile"}
              assistantOpen={isAssistantOpen}
              canOpenAssistant={canOpenAssistant}
              cohortLabel={founderIdentity?.defaultState.cohort ?? dataPack.program.cohort}
              directoryHref={directoryHref}
              founderName={founderName}
              onAssistantToggle={canOpenAssistant
                ? () => {
                    setIsAssistantOpen((current) => !current);
                  }
                : undefined}
              profileHref={profileHref}
              tenantLabel={dataPack.branding.tenantName}
            />
          ) : null}

          <div className="relative z-[1] mx-auto w-full max-w-[1280px] px-3 pb-8 pt-4 sm:px-4 sm:pt-5 lg:px-5 lg:pb-10 xl:px-6">
          <motion.div
            layout
            className="mt-1"
          >
            <div className="min-w-0">
              <AnimatePresence initial={false} mode="wait">
                {activeWorkspaceRoute?.enabled ? (
                  <motion.div
                    key={activeWorkspaceRoute.routeKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                  >
                    <div>
                      {activeWorkspaceRoute.render({
                        onBack: closeWorkspaceRoute,
                        onOpenWidgetSurface: openWidgetSurface,
                      })}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="reference-profile-board"
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                  >
                    <AcceleratorEditorialFounderProfileReferenceSurface
                      assistantOpen={isAssistantOpen}
                      canOpenAssistant={canOpenAssistant}
                      contact={contact}
                      controllerContext={controllerContext}
                      dataPack={dataPack}
                      directoryHref={directoryHref}
                      documents={documents}
                      founderIdentity={founderIdentity}
                      founderSnapshot={founderSnapshot}
                      latestActivity={latestActivity}
                      metricStrip={metricStrip}
                      onAssistantToggle={canOpenAssistant
                        ? () => {
                            setIsAssistantOpen((current) => !current);
                          }
                        : undefined}
                      onOpenDocumentsWorkspace={documentsWorkspaceEnabled ? () => openWidgetSurface("documents") : undefined}
                      onOpenVentureWorkspace={ventureWorkspaceEnabled ? () => openWidgetSurface("venture_summary") : undefined}
                      openTo={openTo}
                      presentation={presentation}
                      profileHref={profileHref}
                      programGoals={programGoals}
                      showTopNav={false}
                      ventureSummary={ventureSummary}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
          </div>
        </>
      )}

      {canOpenAssistant ? (
        <GenericFounderUtilityRail
          aiHighlightColor={dataPack.branding.accentColor}
          slug={controllerContext?.portalSlug ?? null}
          tenantSlug={tenantSlug ?? controllerContext?.tenantSlug ?? null}
          tenantLabel={dataPack.branding.tenantName ?? brandName}
          token={controllerContext?.token ?? null}
          invite={controllerContext?.invite ?? null}
          runtimeFamily={controllerContext?.runtimeFamily === "immigration" ? "immigration" : "accelerator"}
          showClosedShortcuts={false}
          open={isAssistantOpen}
          onOpenChange={setIsAssistantOpen}
        />
      ) : null}

      <AnimatePresence>
        {focusedWidget ? (
          <motion.div
            ref={drilldownDialogRef}
            className="fixed inset-0 z-[70] overflow-auto p-4 backdrop-blur-xl sm:p-6 lg:p-8"
            style={{
              background: "rgba(12, 11, 10, 0.86)",
            }}
            role="dialog"
            aria-modal="true"
            aria-label={focusedWidget.drilldownState.title}
            onClick={closeFocusedWidget}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MOTION_TRANSITION}
          >
            <motion.div
              className="mx-auto max-w-[1120px]"
              onClick={(event) => event.stopPropagation()}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={MOTION_TRANSITION}
            >
              <div
                style={{
                  marginBottom: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ color: "rgba(244, 238, 228, 0.58)", ...T.monoLabel }}>
                    Expanded founder widget
                  </div>
                  <div
                    ref={drilldownHeadingRef}
                    tabIndex={-1}
                    style={{ marginTop: 6, color: RAIL_TEXT, ...T.cardTitle, fontSize: 22, outline: "none" }}
                  >
                    {focusedWidget.drilldownState.title}
                  </div>
                </div>
                <PathwaiButton
                  type="button"
                  colorway="inverse"
                  size="compact"
                  theme={theme}
                  style={{
                    minHeight: 42,
                    borderRadius: 999,
                  }}
                  onClick={closeFocusedWidget}
                  aria-label="Close widget"
                  leading={<X size={16} />}
                >
                  Close
                </PathwaiButton>
              </div>

              <PathwaiFrame
                tone="canvas"
                theme={theme}
                style={{
                  padding: 0,
                  background: "transparent",
                  border: "none",
                }}
              >
                <WidgetSurfaceRenderer
                  widget={focusedWidget}
                  surface="drilldown"
                  controllerContext={controllerContext}
                />
              </PathwaiFrame>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AcceleratorEditorialWidgetPicker
        availableWidgetIds={availableComposerWidgetIds}
        isOpen={composerMode && isWidgetPickerOpen}
        onClose={() => {
          setIsWidgetPickerOpen(false);
          setWidgetPickerColumn(null);
        }}
        onSelectWidget={handleAddComposerWidget}
        defaultColumn={widgetPickerColumn ?? undefined}
      />
    </PortalDesignSystemScope>
  );
}
