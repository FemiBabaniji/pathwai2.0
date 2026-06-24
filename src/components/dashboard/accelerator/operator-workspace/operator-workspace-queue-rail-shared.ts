import type { CSSProperties } from "react";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";

export type FilterOption<T extends string> = {
  count: number;
  id: T;
  label: string;
};

export function buildQueueRowStyles(args: {
  index: number;
  selected: boolean;
}): CSSProperties {
  return {
    padding: "14px 16px",
    borderRadius: 0,
    border: "none",
    borderTop: args.index === 0 ? "none" : `1px solid ${pathwaiStyle.border.subtle}`,
    background: args.selected ? pathwaiStyle.palette.plumSoft : pathwaiStyle.palette.surface,
    boxShadow: args.selected ? `inset 3px 0 0 ${pathwaiStyle.palette.plum}` : undefined,
  };
}
