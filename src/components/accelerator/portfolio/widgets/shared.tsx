"use client";

import type { CSSProperties, ReactNode } from "react";
import type {
  PortfolioLabeledValue,
  PortfolioWidgetQualitySummary,
} from "@/lib/accelerator/portfolio";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
export { DetailSections } from "./shared-detail-sections";

export function lineClampStyle(lines: number): CSSProperties {
  return {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: lines,
    overflow: "hidden",
  };
}

export function WidgetFactCard({
  label,
  value,
  description,
  valueLines = 3,
  descriptionLines = 2,
  minHeight = 0,
}: {
  label: string;
  value: ReactNode;
  description?: ReactNode;
  valueLines?: number;
  descriptionLines?: number;
  minHeight?: number;
}) {
  const { theme } = useAcceleratorPortalSkin();

  return (
    <div
      style={{
        padding: "12px 14px",
        border: `1px solid ${theme.border.subtle}`,
        background: "transparent",
        borderRadius: 14,
        minHeight: minHeight || undefined,
      }}
    >
      <div
        style={{
          color: theme.palette.textSoft,
          fontFamily: "var(--font-inter)",
          fontSize: 11,
          fontWeight: 500,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 8,
          color: theme.palette.text,
          fontFamily: "var(--font-inter)",
          fontSize: 14,
          fontWeight: 400,
          lineHeight: 1.6,
          ...lineClampStyle(valueLines),
        }}
      >
        {value}
      </div>
      {description ? (
        <div
          style={{
            marginTop: 8,
            color: theme.palette.textMuted,
            fontFamily: "var(--font-inter)",
            fontSize: 13,
            fontWeight: 400,
            lineHeight: 1.56,
            ...lineClampStyle(descriptionLines),
          }}
        >
          {description}
        </div>
      ) : null}
    </div>
  );
}

export function CompletenessFooter({
  label,
}: {
  label?: string;
  quality?: PortfolioWidgetQualitySummary;
}) {
  const { theme } = useAcceleratorPortalSkin();
  if (!label) {
    return null;
  }

  return (
    <div
      style={{
        color: theme.palette.textMuted,
        fontFamily: "var(--font-inter)",
        fontSize: 13,
        fontWeight: 400,
        lineHeight: 1.5,
      }}
    >
      {label}
    </div>
  );
}

export function DetailRows({
  rows,
}: {
  rows: readonly PortfolioLabeledValue[];
}) {
  const { theme } = useAcceleratorPortalSkin();

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {rows.map((row) => (
        <div
          key={row.label}
          style={{
            padding: "12px 14px",
            border: `1px solid ${theme.border.subtle}`,
            background: "transparent",
            borderRadius: 14,
          }}
        >
          <div
            style={{
              color: theme.palette.textSoft,
              fontFamily: "var(--font-inter)",
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            {row.label}
          </div>
          <div
            style={{
              marginTop: 8,
              color: theme.palette.text,
              fontFamily: "var(--font-inter)",
              fontSize: 14,
              fontWeight: 400,
              lineHeight: 1.56,
            }}
          >
            {row.value}
          </div>
          {row.sourceLabel ? (
            <div
              style={{
                marginTop: 8,
                color: theme.palette.textSoft,
                fontFamily: "var(--font-inter)",
                fontSize: 11,
                fontWeight: 500,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
              }}
            >
              {row.sourceLabel}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
