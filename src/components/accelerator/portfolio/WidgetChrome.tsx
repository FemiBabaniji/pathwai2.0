"use client";

import type { CSSProperties, ReactNode } from "react";
import type { PortfolioSurface } from "@/lib/accelerator/portfolio";
import { PathwaiFrame, PathwaiTag } from "@/components/pathwai";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";

export function WidgetChrome({
  eyebrow,
  title,
  summary,
  summaryMeta,
  surface,
  children,
  footer,
  actions,
  headerless = false,
  fillBody = false,
  cardStyle,
}: {
  eyebrow: string;
  title: string;
  summary?: string | null;
  summaryMeta?: ReactNode;
  surface: PortfolioSurface;
  children: ReactNode;
  footer?: ReactNode;
  actions?: ReactNode;
  headerless?: boolean;
  fillBody?: boolean;
  cardStyle?: CSSProperties;
}) {
  const { founderPortalCssVariables, founderPortalSurfaceValues, theme } = useAcceleratorPortalSkin();
  const showSurfaceMeta = surface !== "default";
  const surfacePadding =
    surface === "dropdown"
      ? 14
      : surface === "drilldown"
        ? 20
        : 18;

  return (
    <PathwaiFrame
      tone={surface === "drilldown" ? "soft" : "surface"}
      theme={theme}
      style={{
        ...founderPortalCssVariables,
        padding: surfacePadding,
        display: "grid",
        gap: 10,
        borderRadius: founderPortalSurfaceValues.radius.card,
        border: `1px solid ${founderPortalSurfaceValues.cardShell.border}`,
        background: founderPortalSurfaceValues.cardShell.background,
        boxShadow: founderPortalSurfaceValues.cardShell.shadow,
        height: "100%",
        width: "100%",
        minWidth: 0,
        overflow: "hidden",
        gridTemplateRows: fillBody
          ? footer
            ? "auto minmax(0,1fr) auto"
            : "auto minmax(0,1fr)"
          : undefined,
        ...cardStyle,
      }}
    >
      {!headerless ? (
        <div
          style={{
            display: "flex",
            flexWrap: "nowrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ minWidth: 0, flex: "1 1 auto" }}>
            <div
              style={{
                color: theme.palette.textSoft,
                fontFamily: "var(--font-inter)",
                fontSize: 10,
                fontWeight: 600,
                lineHeight: 1.33,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              {eyebrow}
            </div>
            <h3
              style={{
                margin: eyebrow ? "6px 0 0" : 0,
                color: theme.palette.text,
                fontFamily: "var(--font-inter)",
                fontSize: 18,
                fontWeight: 600,
                lineHeight: 1.22,
                letterSpacing: 0,
              }}
            >
              {title}
            </h3>
            {summary ? (
              <p
                style={{
                  margin: "6px 0 0",
                  maxWidth: "52ch",
                  color: theme.palette.textMuted,
                  fontFamily: "var(--font-inter)",
                  fontSize: 14,
                  fontWeight: 400,
                  lineHeight: 1.45,
                }}
              >
                {summary}
              </p>
            ) : null}
            {summaryMeta ? (
              <div
                style={{
                  marginTop: 8,
                  color: theme.palette.textSoft,
                  fontFamily: "var(--font-inter)",
                  fontSize: 11,
                  fontWeight: 500,
                  lineHeight: 1.5,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                {summaryMeta}
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flexShrink: 0 }}>
            {actions}
            {showSurfaceMeta ? (
              <PathwaiTag theme={theme} tone="neutral">
                {surface}
              </PathwaiTag>
            ) : null}
          </div>
        </div>
      ) : null}

      <div style={fillBody ? { minHeight: 0, height: "100%" } : undefined}>{children}</div>

      {footer ? (
        <div style={{ paddingTop: 10 }}>
          {footer}
        </div>
      ) : null}
    </PathwaiFrame>
  );
}
