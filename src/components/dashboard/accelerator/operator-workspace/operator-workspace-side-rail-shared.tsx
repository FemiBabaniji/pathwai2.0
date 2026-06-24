"use client";

import type { CSSProperties, ReactNode } from "react";
import { PathwaiTag } from "@/components/pathwai";
import type { OperatorReviewTask } from "@/lib/accelerator/operator-workspace";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { OperatorWorkspacePanel } from "./PathwaiOperatorWorkspacePrimitives";

export type SideRailStackItem = {
  actions?: ReactNode;
  body: string;
  detail?: string | null;
  key: string;
  markerLabel: string;
  markerTone: "accent" | "neutral" | "success" | "warning";
  task?: OperatorReviewTask;
  title: string;
};

const twoLineClampStyle: CSSProperties = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
};

export function SideRailLoading() {
  return (
    <OperatorWorkspacePanel padding="14px">
      <div className="text-[12.5px]" style={{ color: pathwaiStyle.palette.textMuted }}>
        Loading panel…
      </div>
    </OperatorWorkspacePanel>
  );
}

export function CompactSideRailStack({ items }: { items: SideRailStackItem[] }) {
  return (
    <div style={{ display: "grid", gap: 0, borderTop: `1px solid ${pathwaiStyle.border.subtle}` }}>
      {items.map((item, index) => (
        <div
          key={item.key}
          style={{
            padding: "12px 0",
            display: "grid",
            gap: 6,
            borderTop: index === 0 ? "none" : `1px solid ${pathwaiStyle.border.subtle}`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              alignItems: "flex-start",
              flexWrap: "wrap",
            }}
          >
            <div style={{ color: pathwaiStyle.palette.text, ...T.cardBody, fontWeight: 500 }}>
              {item.title}
            </div>
            <PathwaiTag tone={item.markerTone}>{item.markerLabel}</PathwaiTag>
          </div>
          <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody, ...twoLineClampStyle }}>
            {item.body}
          </div>
          {item.detail ? (
            <div style={{ color: pathwaiStyle.palette.textSoft, ...T.monoLabel }}>
              {item.detail}
            </div>
          ) : null}
          {item.actions ? <div>{item.actions}</div> : null}
        </div>
      ))}
    </div>
  );
}
