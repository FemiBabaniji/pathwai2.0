"use client";

import type { CSSProperties, ReactNode } from "react";
import { useC } from "@/hooks/useC";

export function ControlTableShell({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  const C = useC();

  return (
    <div
      style={{
        border: `1px solid ${C.sep}`,
        borderRadius: 16,
        background: C.bg,
        overflow: "hidden",
        ...style,
      }}
    >
      {children}
    </div>
  );
}
