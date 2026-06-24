"use client";

import { useEffect } from "react";
import { motion, useIsPresent } from "framer-motion";
import { cn } from "@/lib/utils";
import { tabVariants } from "./dock-nav.constants";
import { useMeasure } from "./use-measure";

export const SlidingPanel = ({
  tabId,
  direction,
  onHeightChange,
  children,
}: {
  tabId: string;
  direction: number;
  onHeightChange: (height: number) => void;
  children: React.ReactNode;
}) => {
  const isPresent = useIsPresent();
  const [measureRef, bounds] = useMeasure<HTMLDivElement>();

  useEffect(() => {
    if (isPresent && bounds.height > 0) {
      onHeightChange(bounds.height);
    }
  }, [bounds.height, isPresent, onHeightChange]);

  return (
    <motion.div
      custom={direction}
      variants={tabVariants}
      initial="enter"
      animate="center"
      exit="exit"
      className={cn(
        "left-0 top-0 w-full",
        isPresent ? "relative" : "absolute inset-0 pointer-events-none",
      )}
    >
      <div ref={measureRef}>{children}</div>
    </motion.div>
  );
};
