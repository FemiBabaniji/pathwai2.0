"use client";

import type { CSSProperties } from "react";
import { PathwaiTag } from "@/components/pathwai";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";

export type FounderAttentionItem = {
  key: string;
  markerLabel: string;
  markerTone: "accent" | "success" | "warning" | "neutral";
  summary: string;
  detectedAtLabel: string | null;
  title: string;
};

export type FounderWidgetItem = {
  completenessLabel: string;
  confidenceLabel: string;
  dimensionLabel: string | null;
  freshnessLabel: string;
  hasGap: boolean;
  key: string;
  markerLabel: string;
  markerTone: "accent" | "success" | "warning" | "neutral";
  suggestedAction: string | null;
  summary: string;
  title: string;
};

export function rankWidgetAuditRow(item: { hasGap?: boolean; markerLabel: string }) {
  if (item.hasGap === false) return 4;
  switch (item.markerLabel) {
    case "high":
      return 0;
    case "medium":
      return 1;
    case "low":
      return 2;
    case "healthy":
      return 4;
    default:
      return 3;
  }
}

export function CompactSignalRow(args: {
  markerLabel: string;
  markerTone: "accent" | "success" | "warning" | "neutral";
  summary: string;
  style?: CSSProperties;
  timestamp: string | null;
  title: string;
}) {
  return (
    <div style={{ padding: "12px 0", display: "grid", gap: 6, ...args.style }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0 }}>
          <PathwaiTag tone={args.markerTone}>{args.markerLabel}</PathwaiTag>
          <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>{args.title}</div>
        </div>
        {args.timestamp ? <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>{args.timestamp}</div> : null}
      </div>
      <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody, ...twoLineClampStyle }}>{args.summary}</div>
    </div>
  );
}

export function CompactAuditLedgerRow(args: {
  expanded: boolean;
  isMobile: boolean;
  item: FounderWidgetItem;
  onToggle: () => void;
  style?: CSSProperties;
}) {
  return (
    <button type="button" onClick={args.onToggle} aria-expanded={args.expanded} style={{ width: "100%", border: "none", background: "transparent", textAlign: "left", cursor: "pointer", padding: "10px 14px", display: "grid", gap: 0, boxShadow: `inset 2px 0 0 ${buildAuditRowAccent(args.item)}`, ...args.style }}>
      <div style={{ display: "grid", gridTemplateColumns: args.isMobile ? "minmax(0, 1fr) auto" : "minmax(148px, 0.52fr) minmax(160px, auto) minmax(0, 1fr) auto", gap: 12, alignItems: "center" }}>
        <div style={{ display: "grid", gap: 4, minWidth: 0, gridColumn: args.isMobile ? "1 / -1" : undefined }}>
          <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>{args.item.title}</div>
          {args.isMobile ? (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <PathwaiTag tone={args.item.markerTone}>{args.item.markerLabel}</PathwaiTag>
              {args.item.dimensionLabel ? <PathwaiTag tone="neutral">{args.item.dimensionLabel}</PathwaiTag> : null}
              <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>{args.expanded ? "Hide" : "Detail"}</div>
            </div>
          ) : null}
        </div>

        {!args.isMobile ? (
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", minWidth: 0 }}>
            <PathwaiTag tone={args.item.markerTone}>{args.item.markerLabel}</PathwaiTag>
            {args.item.dimensionLabel ? <PathwaiTag tone="neutral">{args.item.dimensionLabel}</PathwaiTag> : null}
          </div>
        ) : null}

        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody, ...(args.isMobile ? twoLineClampStyle : singleLineClampStyle), gridColumn: args.isMobile ? "1 / -1" : undefined }}>{args.item.summary}</div>
        {!args.isMobile ? <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel, textAlign: "right" }}>{args.expanded ? "Hide" : "Detail"}</div> : null}
      </div>

      {args.expanded ? (
        <div style={{ display: "grid", gap: 6, paddingTop: 8, marginTop: 8, borderTop: `1px solid ${pathwaiStyle.border.subtle}` }}>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>{[args.item.completenessLabel, args.item.confidenceLabel, args.item.freshnessLabel].join(" · ")}</div>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>{args.item.suggestedAction ? `Next action: ${args.item.suggestedAction}` : "No immediate operator follow-up is required for this widget right now."}</div>
        </div>
      ) : null}
    </button>
  );
}

function buildAuditRowAccent(args: {
  hasGap: boolean;
  markerTone: "accent" | "success" | "warning" | "neutral";
}) {
  if (!args.hasGap) return "transparent";
  switch (args.markerTone) {
    case "accent":
      return pathwaiStyle.palette.plum;
    case "warning":
      return pathwaiStyle.palette.amber;
    case "success":
      return pathwaiStyle.palette.sage;
    default:
      return pathwaiStyle.border.strong;
  }
}

export const twoLineClampStyle: CSSProperties = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
};

const singleLineClampStyle: CSSProperties = {
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};
