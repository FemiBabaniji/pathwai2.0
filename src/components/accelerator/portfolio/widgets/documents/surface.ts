"use client";

import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";

export type ExplorerLayout = "drilldown" | "rail" | "workspace";

export const WORKSPACE_DOCUMENT_TILE_WIDTH = "max-w-[216px]";

export const DOCUMENT_SURFACE = {
  bg: "var(--bg)",
  surface: "var(--bg-card)",
  surfaceAlt: "var(--bg-soft)",
  surfaceHover: "var(--bg-row-hover)",
  ink: "var(--ink-900)",
  ink2: "var(--ink-700)",
  ink3: "var(--ink-500)",
  ink4: "var(--ink-400)",
  line: "var(--divider)",
  line2: "var(--divider-strong)",
  line3: "var(--ink-300)",
  ok: "var(--success)",
  magic: "var(--accent)",
} as const;

export function previewWrapperClass(item: DocumentsExplorerItem, layout: ExplorerLayout) {
  if (item.previewKind === "deck") {
    return layout === "workspace" ? "md:col-span-2" : "sm:col-span-2";
  }

  if (layout === "workspace") {
    return WORKSPACE_DOCUMENT_TILE_WIDTH;
  }

  return "max-w-[320px]";
}
