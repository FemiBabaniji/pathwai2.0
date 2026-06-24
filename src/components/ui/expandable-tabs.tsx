"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { type LucideIcon } from "lucide-react";
import { useOnClickOutside } from "usehooks-ts";
import { cn } from "@/lib/utils";

interface Tab {
  title: string;
  icon: LucideIcon;
  type?: "tab";
}

interface Separator {
  type: "separator";
}

export type TabItem = Tab | Separator;

interface ExpandableTabsProps {
  tabs: TabItem[];
  className?: string;
  activeColor?: string;
  onChange?: (index: number | null) => void;
  defaultSelected?: number | null;
  orientation?: "horizontal" | "vertical";
  expanded?: boolean;
}

const buttonVariants = {
  initial: (isVertical: boolean) => ({
    gap: 0,
    paddingLeft: isVertical ? ".625rem" : ".5rem",
    paddingRight: isVertical ? ".625rem" : ".5rem",
  }),
  animate: ({ expanded, isVertical }: { expanded: boolean; isVertical: boolean }) => ({
    gap: expanded ? ".625rem" : 0,
    paddingLeft: expanded ? (isVertical ? ".875rem" : "1rem") : isVertical ? ".625rem" : ".5rem",
    paddingRight: expanded ? (isVertical ? ".875rem" : "1rem") : isVertical ? ".625rem" : ".5rem",
  }),
};

const spanVariants = {
  initial: { width: 0, opacity: 0 },
  animate: { width: "auto", opacity: 1 },
  exit: { width: 0, opacity: 0 },
};

const transition = {
  delay: 0.08,
  type: "spring" as const,
  bounce: 0,
  duration: 0.45,
};

export function ExpandableTabs({
  tabs,
  className,
  activeColor = "text-primary",
  onChange,
  defaultSelected = null,
  orientation = "horizontal",
  expanded,
}: ExpandableTabsProps) {
  const [selected, setSelected] = React.useState<number | null>(defaultSelected);
  const outsideClickRef = React.useRef<HTMLDivElement>(null);
  const isVertical = orientation === "vertical";
  const isExpanded = expanded ?? !isVertical;

  useOnClickOutside(outsideClickRef as React.RefObject<HTMLElement>, () => {
    setSelected(defaultSelected);
    onChange?.(defaultSelected);
  });

  const handleSelect = (index: number) => {
    setSelected((current) => (current === index ? defaultSelected : index));
    onChange?.(index);
  };

  const Separator = () => (
    <div
      className={cn(
        isVertical ? "mx-2 h-px w-auto bg-border" : "mx-1 h-6 w-px bg-border",
      )}
      aria-hidden="true"
    />
  );

  return (
    <div
      ref={outsideClickRef}
      className={cn(
        "border bg-background",
        isVertical
          ? "flex flex-col gap-1 rounded-xl p-2"
          : "flex flex-wrap items-center gap-2 rounded-2xl p-1 shadow-sm",
        className,
      )}
    >
      {tabs.map((tab, index) => {
        if (tab.type === "separator") {
          return <Separator key={`separator-${index}`} />;
        }

        const Icon = tab.icon;
        const isSelected = selected === index;

        return (
          <motion.button
            key={tab.title}
            variants={buttonVariants}
            initial="initial"
            animate="animate"
            custom={{ expanded: isExpanded, isVertical }}
            onClick={() => handleSelect(index)}
            transition={transition}
            className={cn(
              "relative flex items-center overflow-hidden text-sm font-medium transition-colors duration-200",
              isVertical
                ? "w-full justify-start rounded-lg py-2.5"
                : "rounded-xl px-4 py-2",
              isSelected
                ? cn("bg-muted", activeColor)
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon size={18} />
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.span
                  variants={spanVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={transition}
                  className="overflow-hidden whitespace-nowrap text-[13px] font-medium tracking-[-0.02em]"
                >
                  {tab.title}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
