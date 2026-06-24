"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { cn } from "@/lib/utils";
import { HEIGHT_SPRING } from "./dock-nav/dock-nav.constants";
import { DockButton } from "./dock-nav/dock-button";
import { SlidingPanel } from "./dock-nav/sliding-panel";
import type { DockNavProps } from "./dock-nav/dock-nav.types";

export const DockNav = ({
  tabs,
  renderPanel,
  className,
  defaultTabId = null,
}: DockNavProps) => {
  const [activeTab, setActiveTab] = useState<string | null>(defaultTabId);
  const [direction, setDirection] = useState(1);
  const [contentHeight, setContentHeight] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const isOpen = activeTab !== null;
  const tabOrder = tabs.map((tab) => tab.id);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!rootRef.current?.contains(target)) {
        setActiveTab(null);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  const handleHeightChange = useCallback((height: number) => {
    setContentHeight((current) => (Math.abs(current - height) < 0.5 ? current : height));
  }, []);

  const handleTabClick = useCallback((tabId: string) => {
    setActiveTab((current) => {
      if (current === tabId) return null;
      if (current !== null) {
        const prevIdx = tabOrder.indexOf(current);
        const newIdx = tabOrder.indexOf(tabId);
        setDirection(newIdx > prevIdx ? 1 : -1);
      } else {
        setDirection(1);
      }
      return tabId;
    });
  }, [tabOrder]);

  return (
    <motion.div
      ref={rootRef}
      className={cn("relative inline-flex flex-col overflow-visible rounded-[32px]", className)}
      animate={{
        backgroundColor: isOpen ? "#141414" : "rgba(0,0,0,0)",
        borderColor: isOpen ? "rgba(255,255,255,0.055)" : "rgba(255,255,255,0)",
      }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="card-glow"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_15px_5px_rgba(255,255,255,0.02)]"
            initial={{ opacity: 0, x: -14, y: 10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 14, y: 10 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
          />
        ) : null}
      </AnimatePresence>

      <motion.div
        initial={false}
        animate={{ height: isOpen ? contentHeight : 0 }}
        transition={HEIGHT_SPRING}
        className="absolute bottom-full left-1/2 z-50 mb-2 w-max -translate-x-1/2 overflow-visible"
        style={{ willChange: "height" }}
      >
        <AnimatePresence initial={false} mode="sync" custom={direction}>
          {activeTab ? (
            <SlidingPanel
              key={activeTab}
              tabId={activeTab}
              direction={direction}
              onHeightChange={handleHeightChange}
            >
              {renderPanel(activeTab, { close: () => setActiveTab(null) })}
            </SlidingPanel>
          ) : null}
        </AnimatePresence>
      </motion.div>

      <div className="relative z-10 flex justify-center p-[7px]">
        <LayoutGroup>
          <div className="flex items-center gap-[1px] rounded-full bg-[#202020] p-[5px]">
            {tabs.map((tab) => (
              <DockButton
                key={tab.id}
                tab={tab}
                isActive={activeTab === tab.id}
                onClick={() => handleTabClick(tab.id)}
              />
            ))}
          </div>
        </LayoutGroup>
      </div>
    </motion.div>
  );
};

export default DockNav;
