"use client";

import type { CSSProperties, ReactNode } from "react";
import { useC } from "@/hooks/useC";

type StatusChipProps = {
  children: ReactNode;
  tone?: "default" | "healthy" | "warning" | "blocked" | "muted";
  style?: CSSProperties;
};

export function StatusChip({ children, tone = "default", style }: StatusChipProps) {
  const C = useC();

  const palette = {
    default: { background: C.void, border: C.sep, color: C.t1 },
    healthy: { background: "#eef4ee", border: "#d8e6d8", color: "#39513d" },
    warning: { background: "#f7f0e6", border: "#eadcc5", color: "#73562d" },
    blocked: { background: "#f6eaea", border: "#ebd5d5", color: "#7f3939" },
    muted: { background: C.bg, border: C.sep, color: C.t3 },
  }[tone];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        minHeight: 24,
        padding: "4px 8px",
        borderRadius: 999,
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.color,
        fontSize: 11,
        fontFamily: "'DM Mono', monospace",
        ...style,
      }}
    >
      {children}
    </span>
  );
}
