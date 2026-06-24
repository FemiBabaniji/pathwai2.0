"use client";

import type { CSSProperties, ReactNode } from "react";
import { getPathwaiFrameStyles, pathwaiStyle } from "@/lib/design-system/pathwai/style";

type ControlTileProps = {
  children: ReactNode;
  active?: boolean;
  style?: CSSProperties;
  padding?: number | string;
};

export function ControlTile({
  children,
  active = false,
  style,
  padding = 16,
}: ControlTileProps) {
  return (
    <div
      style={{
        ...getPathwaiFrameStyles(active ? "soft" : "surface", pathwaiStyle),
        boxShadow: active
          ? "0 18px 40px rgba(79, 70, 229, 0.08)"
          : "0 1px 0 rgba(27, 27, 24, 0.03)",
        padding,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

type ControlTileSectionProps = {
  children: ReactNode;
  style?: CSSProperties;
};

export function ControlTileHeader({ children, style }: ControlTileSectionProps) {
  return <div style={{ display: "grid", gap: 8, ...style }}>{children}</div>;
}

export function ControlTileBody({ children, style }: ControlTileSectionProps) {
  return <div style={{ display: "grid", gap: 10, ...style }}>{children}</div>;
}

export function ControlTileFooter({ children, style }: ControlTileSectionProps) {
  return <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", ...style }}>{children}</div>;
}
