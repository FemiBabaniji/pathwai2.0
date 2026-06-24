"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { DOCK_SPRING } from "./dock-nav.constants";
import type { DockTabConfig } from "./dock-nav.types";
import { useMeasure } from "./use-measure";

export const DockButton = ({
  tab,
  isActive,
  onClick,
}: {
  tab: DockTabConfig;
  isActive: boolean;
  onClick: () => void;
}) => {
  const Icon = tab.icon;
  const [ghostRef, { width: labelWidth }] = useMeasure<HTMLSpanElement>();

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.82 }}
      initial={false}
      transition={DOCK_SPRING}
      className="relative flex items-center rounded-3xl px-[10px] py-[9px] outline-none select-none"
    >
      <span
        ref={ghostRef}
        aria-hidden="true"
        className="pointer-events-none absolute opacity-0 whitespace-nowrap pl-[7px] pr-[2px] text-[13px] font-medium tracking-[0.005em]"
      >
        {tab.label}
      </span>

      {isActive ? (
        <motion.div
          layoutId="dock-pill"
          layout="position"
          className="absolute inset-0 rounded-3xl bg-white/[0.09]"
          initial={false}
          transition={DOCK_SPRING}
        />
      ) : null}

      <Icon
        className={cn(
          "relative z-10 h-[18px] w-[18px] shrink-0 transition-colors duration-150",
          isActive ? "text-white" : "text-white/30",
        )}
        strokeWidth={isActive ? 2 : 1.5}
      />

      <motion.div
        className="overflow-hidden shrink-0"
        initial={false}
        animate={{
          width: isActive ? labelWidth : 0,
          opacity: isActive ? 1 : 0,
        }}
        transition={DOCK_SPRING}
      >
        <span className="relative z-10 block whitespace-nowrap pl-[7px] pr-[2px] text-[13px] font-medium tracking-[0.005em] text-white">
          {tab.label}
        </span>
      </motion.div>
    </motion.button>
  );
};
