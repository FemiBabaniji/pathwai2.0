"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useC } from "@/hooks/useC";
import { SectionIndexLabel } from "./SectionIndexLabel";

type ControlStepTileProps = {
  index: string;
  label: string;
  headline: string;
  active: boolean;
  done: boolean;
  onClick: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  hideBorderBottom?: boolean;
};

export function ControlStepTile({
  index,
  label,
  headline,
  active,
  done,
  onClick,
  children,
  footer,
  hideBorderBottom = false,
}: ControlStepTileProps) {
  const C = useC();

  return (
    <div
      style={{
        borderBottom: hideBorderBottom ? "none" : `1px solid ${C.sep}`,
        background: active ? C.void : C.bg,
      }}
    >
      <button
        type="button"
        onClick={onClick}
        style={{
          width: "100%",
          border: "none",
          background: "transparent",
          padding: "18px 20px",
          textAlign: "left",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          cursor: "pointer",
        }}
      >
        <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
          <SectionIndexLabel>
            {index} {label}
          </SectionIndexLabel>
          <div style={{ fontSize: 18, lineHeight: 1.12, letterSpacing: "-0.03em", color: C.t1, fontWeight: 500 }}>
            {headline}
          </div>
        </div>
        <div
          style={{
            minWidth: 24,
            height: 24,
            borderRadius: 999,
            border: `1px solid ${done ? C.green : active ? C.t3 : C.sep}`,
            background: done ? C.green : active ? C.bg : "transparent",
            color: done ? "#fff" : active ? C.t1 : C.t4,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 10,
            fontFamily: "'DM Mono', monospace",
            flexShrink: 0,
          }}
        >
          {done ? "✓" : index}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {active ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ padding: "0 20px 20px", display: "grid", gap: 14 }}>
              {children}
              {footer}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
