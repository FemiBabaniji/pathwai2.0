"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  PathwaiFrame,
  PathwaiTag,
} from "@/components/pathwai";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";

export {
  PathwaiDashboardCardButton as OperatorWorkspaceCardButton,
  PathwaiDashboardEmptyState as OperatorWorkspaceEmptyState,
  PathwaiDashboardInput as OperatorWorkspaceInput,
  PathwaiDashboardMetaGrid as OperatorWorkspaceMetaGrid,
  PathwaiDashboardPanel as OperatorWorkspacePanel,
  PathwaiDashboardSelect as OperatorWorkspaceSelect,
  PathwaiDashboardSurfaceHeader as OperatorWorkspaceSurfaceHeader,
  PathwaiDashboardTextarea as OperatorWorkspaceTextarea,
} from "../PathwaiAcceleratorDashboardPrimitives";

export function OperatorWorkspaceShell(args: {
  header: ReactNode;
  queueRail: ReactNode;
  detail: ReactNode;
  sideRail: ReactNode;
  headerPlacement?: "bottom" | "top";
  presentation?: "workspace" | "preview";
}) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";
  const isTablet = breakpoint === "md";
  const isPreview = args.presentation === "preview";
  const headerPlacement = args.headerPlacement ?? "top";
  const [viewportWidth, setViewportWidth] = useState(1440);

  useEffect(() => {
    const updateWidth = () => {
      setViewportWidth(window.innerWidth);
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const showThreeColumnRail = !isMobile && !isTablet && viewportWidth >= 1200;
  const workspaceGrid = (
    <div
      style={{
        display: "grid",
        gap: 14,
        gridTemplateColumns: isMobile
          ? "1fr"
          : isTablet || !showThreeColumnRail
            ? "minmax(264px, 300px) minmax(0, 1fr)"
            : "minmax(260px, 296px) minmax(0, 1.08fr) minmax(232px, 268px)",
        alignItems: "start",
      }}
    >
      <div style={{ minWidth: 0 }}>{args.queueRail}</div>
      <div style={{ minWidth: 0 }}>{args.detail}</div>
      <div style={{ minWidth: 0, gridColumn: isTablet || !showThreeColumnRail ? "1 / -1" : undefined }}>
        {args.sideRail}
      </div>
    </div>
  );

  return (
    <div
      style={{
        minHeight: isPreview ? "auto" : "100vh",
        background: pathwaiStyle.palette.canvas,
        padding: isPreview
          ? (isMobile ? "14px" : "18px")
          : (isMobile ? "18px 14px 32px" : "20px 20px 40px"),
        display: "grid",
        gap: 14,
      }}
    >
      {headerPlacement === "top" ? args.header : null}
      {workspaceGrid}
      {headerPlacement === "bottom" ? args.header : null}
    </div>
  );
}

export function OperatorWorkspaceCompactHeader(args: {
  detail?: string;
  label: string;
  meta?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div style={{ display: "grid", gap: args.detail ? 6 : 0, ...args.style }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "flex-start",
          flexWrap: "wrap",
        }}
      >
        <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 15 }}>
          {args.label}
        </div>
        {args.meta}
      </div>
      {args.detail ? (
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          {args.detail}
        </div>
      ) : null}
    </div>
  );
}

export function OperatorWorkspaceRefinementMeta(args: {
  labels: readonly string[];
}) {
  if (args.labels.length === 0) {
    return null;
  }

  return (
    <>
      {args.labels.map((label) => (
        <PathwaiTag key={label} tone="neutral">
          {label}
        </PathwaiTag>
      ))}
    </>
  );
}

export function OperatorWorkspaceCompactFactGrid(args: {
  items: Array<{ label: string; value: ReactNode }>;
  minColumnWidth?: number;
  style?: CSSProperties;
}) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";

  return (
    <div
      style={{
        display: "grid",
        gap: 10,
        gridTemplateColumns: isMobile
          ? "1fr"
          : `repeat(auto-fit, minmax(${args.minColumnWidth ?? 140}px, 1fr))`,
        ...args.style,
      }}
    >
      {args.items.map((item) => (
        <PathwaiFrame
          key={item.label}
          tone="surface"
          style={{
            padding: "10px 0 0",
            border: "none",
            borderTop: `1px solid ${pathwaiStyle.border.subtle}`,
            borderRadius: 0,
            display: "grid",
            gap: 4,
            background: "transparent",
          }}
        >
          <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>{item.label}</div>
          <div
            style={{
              color: pathwaiStyle.palette.text,
              ...T.cardBody,
              overflowWrap: "anywhere",
              wordBreak: "break-word",
            }}
          >
            {item.value}
          </div>
        </PathwaiFrame>
      ))}
    </div>
  );
}
