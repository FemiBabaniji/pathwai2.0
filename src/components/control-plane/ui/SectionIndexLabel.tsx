"use client";

import type { CSSProperties, ReactNode } from "react";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";

type SectionIndexLabelProps = {
  children: ReactNode;
  style?: CSSProperties;
};

export function SectionIndexLabel({ children, style }: SectionIndexLabelProps) {
  return (
    <div
      style={{
        color: pathwaiStyle.palette.textSoft,
        ...T.monoLabel,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
