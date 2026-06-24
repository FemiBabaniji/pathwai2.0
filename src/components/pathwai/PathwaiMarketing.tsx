"use client";

import type { CSSProperties, ReactNode } from "react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { pathwaiStyle, type PathwaiFrameTone, type PathwaiStyle } from "@/lib/design-system/pathwai";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { PathwaiFrame } from "./PathwaiPrimitives";

type PathwaiSectionProps = { background?: string; borderBottom?: boolean; borderTop?: boolean; children: ReactNode; id?: string; maxWidth?: number; padding: string; theme?: PathwaiStyle };

export function PathwaiSection({
  background = "transparent",
  borderBottom = false,
  borderTop = false,
  children,
  id,
  maxWidth,
  padding,
  theme = pathwaiStyle,
}: PathwaiSectionProps) {
  return (
    <section
      id={id}
      style={{
        padding,
        background,
        borderTop: borderTop ? `1px solid ${theme.border.subtle}` : undefined,
        borderBottom: borderBottom ? `1px solid ${theme.border.subtle}` : undefined,
      }}
    >
      <div
        style={{
          maxWidth,
          margin: "0 auto",
        }}
      >
        {children}
      </div>
    </section>
  );
}

type PathwaiSectionHeaderProps = { body: string; bodyMaxWidth?: number; eyebrow: string; style?: CSSProperties; theme?: PathwaiStyle; title: string; titleMaxWidth?: number; titleSize?: string };

export function PathwaiSectionHeader({
  body,
  bodyMaxWidth = 420,
  eyebrow,
  style,
  theme = pathwaiStyle,
  title,
  titleMaxWidth = 620,
  titleSize = "clamp(30px, 3vw, 42px)",
}: PathwaiSectionHeaderProps) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";

  return (
    <div
      style={{
        display: "grid",
        gap: isMobile ? 14 : 24,
        gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 0.94fr) minmax(320px, 0.72fr)",
        alignItems: "end",
        ...style,
      }}
    >
      <div style={{ display: "grid", gap: 14, maxWidth: titleMaxWidth }}>
        <div style={{ color: theme.palette.textSoft, ...T.sectionEyebrow }}>
          {eyebrow}
        </div>
        <h2
          style={{
            ...T.sectionTitle,
            fontSize: titleSize,
            color: theme.palette.text,
            margin: 0,
            maxWidth: isMobile ? 760 : titleMaxWidth,
            textWrap: "balance",
          }}
        >
          {title}
        </h2>
      </div>
      <p
        style={{
          maxWidth: isMobile ? 680 : bodyMaxWidth,
          justifySelf: isMobile ? "start" : "end",
          ...T.sectionBody,
          color: theme.palette.textMuted,
          margin: 0,
        }}
      >
        {body}
      </p>
    </div>
  );
}

type PathwaiStatsStripItem = { label: string; value: string };

type PathwaiStatsStripProps = { items: PathwaiStatsStripItem[]; style?: CSSProperties; theme?: PathwaiStyle };

export function PathwaiStatsStrip({ items, style, theme = pathwaiStyle }: PathwaiStatsStripProps) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "repeat(2, minmax(0, 1fr))" : `repeat(${items.length}, minmax(0, 1fr))`,
        gap: isMobile ? 12 : 14,
        ...style,
      }}
    >
      {items.map((item) => (
        <div key={item.label} style={{ paddingTop: 12, borderTop: `1px solid ${theme.border.strong}` }}>
          <div style={{ color: theme.palette.textSoft, ...T.metricLabel }}>{item.label}</div>
          <div style={{ marginTop: 6, color: theme.palette.text, ...T.metricValue, fontSize: 21 }}>
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

type PathwaiDarkCalloutProps = { actions?: ReactNode; body?: ReactNode; eyebrow: string; footer?: ReactNode; style?: CSSProperties; theme?: PathwaiStyle; title: ReactNode; titleSize?: number; titleWidth?: number };

export function PathwaiDarkCallout({
  actions,
  body,
  eyebrow,
  footer,
  style,
  theme = pathwaiStyle,
  title,
  titleSize = 36,
  titleWidth = 460,
}: PathwaiDarkCalloutProps) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";

  return (
    <PathwaiFrame
      tone="dark"
      theme={theme}
      style={{
        padding: isMobile ? 24 : "30px 30px",
        ...style,
      }}
    >
      <div style={{ color: "rgba(255, 252, 248, 0.62)", marginBottom: 10, ...T.sectionEyebrow }}>
        {eyebrow}
      </div>
      <div style={{ ...T.sectionTitle, fontSize: isMobile ? 28 : titleSize, lineHeight: 1.08, maxWidth: titleWidth }}>
        {title}
      </div>
      {body ? (
        <div style={{ marginTop: 14, color: "rgba(255, 252, 248, 0.76)", maxWidth: titleWidth, ...T.sectionBody, lineHeight: 1.68 }}>
          {body}
        </div>
      ) : null}
      {footer ? (
        <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid rgba(255,252,248,0.12)" }}>
          {footer}
        </div>
      ) : null}
      {actions ? (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
          {actions}
        </div>
      ) : null}
    </PathwaiFrame>
  );
}

type PathwaiRailListBaseItem = { body: string; title: string };

type PathwaiRailListProps<T extends PathwaiRailListBaseItem> = { getKey?: (item: T, index: number) => string; items: T[]; markerWidth?: number; renderMarker?: (item: T, index: number) => ReactNode; rowPadding?: string; style?: CSSProperties; theme?: PathwaiStyle; tone?: PathwaiFrameTone };

export function PathwaiRailList<T extends PathwaiRailListBaseItem>({
  getKey,
  items,
  markerWidth = 72,
  renderMarker,
  rowPadding = "20px 24px",
  style,
  theme = pathwaiStyle,
  tone = "soft",
}: PathwaiRailListProps<T>) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";

  return (
    <PathwaiFrame tone={tone} theme={theme} style={{ padding: 0, overflow: "hidden", ...style }}>
      {items.map((item, index) => (
        <div
          key={getKey ? getKey(item, index) : `${item.title}-${index}`}
          style={{
            display: "grid",
            gridTemplateColumns: isMobile || !renderMarker ? "1fr" : `${markerWidth}px minmax(0, 1fr)`,
            gap: isMobile ? 8 : 18,
            padding: isMobile ? "18px 18px" : rowPadding,
            borderTop: index === 0 ? "none" : `1px solid ${theme.border.subtle}`,
            alignItems: "start",
          }}
        >
          {!isMobile && renderMarker ? renderMarker(item, index) : null}
          <div>
            {isMobile && renderMarker ? (
              <div style={{ marginBottom: 8 }}>
                {renderMarker(item, index)}
              </div>
            ) : null}
            <div style={{ color: theme.palette.text, ...T.cardTitle, fontSize: 19, lineHeight: 1.18 }}>
              {item.title}
            </div>
            <div style={{ marginTop: 8, color: theme.palette.textMuted, ...T.cardBody, lineHeight: 1.62 }}>
              {item.body}
            </div>
          </div>
        </div>
      ))}
    </PathwaiFrame>
  );
}
