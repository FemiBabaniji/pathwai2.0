"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UniqueAccordionItem {
  id: string;
  number: string;
  title: string;
  content: string;
  eyebrow?: string;
  icon?: React.ReactNode;
}

interface UniqueAccordionProps {
  items?: UniqueAccordionItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  className?: string;
  orientation?: "vertical" | "horizontal";
  showContent?: boolean;
}

const demoItems: UniqueAccordionItem[] = [
  {
    id: "design",
    number: "01",
    title: "Design",
    content:
      "We craft pixel-perfect interfaces that blend aesthetics with functionality, creating memorable digital experiences.",
  },
  {
    id: "development",
    number: "02",
    title: "Development",
    content:
      "Building robust, scalable solutions with modern technologies that stand the test of time and traffic.",
  },
  {
    id: "strategy",
    number: "03",
    title: "Strategy",
    content:
      "Data-driven insights and creative thinking combine to position your brand for lasting success.",
  },
  {
    id: "growth",
    number: "04",
    title: "Growth",
    content:
      "Sustainable scaling strategies that transform startups into industry leaders through measurable results.",
  },
];

export function UniqueAccordion({
  items = demoItems,
  value,
  defaultValue,
  onValueChange,
  className,
  orientation = "vertical",
  showContent = true,
}: UniqueAccordionProps) {
  const initialValue = defaultValue ?? items[0]?.id ?? null;
  const [internalValue, setInternalValue] = React.useState<string | null>(initialValue);
  const activeId = value !== undefined ? value : internalValue;
  const activeItem = items.find((item) => item.id === activeId) ?? null;
  const isHorizontal = orientation === "horizontal";
  const accordionId = React.useId();

  React.useEffect(() => {
    if (value !== undefined) return;
    if (items.length === 0) {
      setInternalValue(null);
      return;
    }
    if (internalValue && items.some((item) => item.id === internalValue)) return;
    setInternalValue(items[0]?.id ?? null);
  }, [internalValue, items, value]);

  const handleToggle = (id: string) => {
    const nextValue = activeId === id ? null : id;
    if (value === undefined) {
      setInternalValue(nextValue);
    }
    onValueChange?.(nextValue);
  };

  if (isHorizontal) {
    return (
      <div className={cn("w-full", className)}>
        <div className="flex flex-col gap-4">
          <div
            className="grid gap-3 overflow-x-auto pb-2 pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ gridTemplateColumns: `repeat(${Math.max(items.length, 1)}, minmax(220px, 1fr))` }}
          >
            {items.map((item) => {
              const isActive = activeId === item.id;
              const panelId = `${accordionId}-${item.id}`;

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggle(item.id)}
                  aria-expanded={isActive}
                  aria-controls={showContent ? panelId : undefined}
                  className={cn(
                    "group relative flex w-full flex-col rounded-[1.05rem] border px-4 py-3.5 text-center shadow-[0_14px_32px_-30px_rgba(10,10,10,0.38)] transition-colors",
                    isActive
                      ? "border-zinc-300 bg-zinc-100"
                      : "border-zinc-200 bg-zinc-50/88 hover:bg-zinc-100/70",
                  )}
                  initial={false}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={cn(
                        "inline-flex min-w-11 items-center justify-center rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] transition-colors",
                        isActive ? "bg-zinc-950 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200",
                      )}
                    >
                      {item.number}
                    </span>
                    <motion.div
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500"
                      animate={{ rotate: isActive ? 90 : 0 }}
                      transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    >
                      <ChevronRight className="h-3 w-3" />
                    </motion.div>
                  </div>

                  <div className="mt-4 flex flex-col items-center">
                    <div
                      className={cn(
                        "grid h-9 w-9 place-items-center rounded-[0.9rem] border transition-colors",
                        isActive
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-600",
                      )}
                    >
                      {item.icon ? item.icon : <span className="text-sm font-medium">{item.number}</span>}
                    </div>
                    <div className="mt-3 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      {item.eyebrow ?? `Step ${item.number}`}
                    </div>
                    <motion.h3
                      className="mt-1 text-[14px] font-semibold tracking-tight text-foreground"
                      animate={{ y: isActive ? -2 : 0 }}
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    >
                      {item.title}
                    </motion.h3>
                    <p className="mt-2 max-w-[24ch] text-[13px] leading-5 text-muted-foreground">
                      {item.content}
                    </p>
                  </div>

                  <div className="mt-4 h-px w-full bg-border" aria-hidden="true">
                    <motion.div
                      className="h-full origin-left bg-foreground"
                      initial={false}
                      animate={{ scaleX: isActive ? 1 : 0 }}
                      transition={{ type: "spring", stiffness: 320, damping: 30 }}
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>

          {showContent ? (
            <AnimatePresence mode="wait">
              {activeItem ? (
                <motion.div
                  key={activeItem.id}
                  id={`${accordionId}-${activeItem.id}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  className="rounded-[1.6rem] border border-border bg-background px-5 py-5 shadow-[0_28px_60px_-48px_rgba(10,10,10,0.6)]"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="max-w-2xl">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-full bg-foreground text-sm font-medium tracking-wide text-background">
                          {activeItem.icon ? activeItem.icon : activeItem.number}
                        </div>
                        <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                          {activeItem.eyebrow ?? `Step ${activeItem.number}`}
                        </div>
                      </div>
                      <h3 className="mt-4 text-2xl font-medium tracking-tight text-foreground">{activeItem.title}</h3>
                      <motion.p
                        className="mt-3 text-sm leading-7 text-muted-foreground"
                        initial={{ y: -8, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -8, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 320, damping: 26 }}
                      >
                        {activeItem.content}
                      </motion.p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggle(activeItem.id)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                    >
                      Hide details
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("w-full max-w-xl", className)}>
      <div className="space-y-0">
        {items.map((item) => {
          const isActive = activeId === item.id;
          const panelId = `${accordionId}-${item.id}`;

          return (
            <div key={item.id}>
              <motion.button
                type="button"
                onClick={() => handleToggle(item.id)}
                aria-expanded={isActive}
                aria-controls={showContent ? panelId : undefined}
                className="group relative w-full"
                initial={false}
              >
                <div className="flex items-center gap-6 px-1 py-5">
                  <div
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-colors",
                      isActive
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-muted/60 text-muted-foreground",
                    )}
                  >
                    {item.icon ? item.icon : <span className="text-sm font-medium">{item.number}</span>}
                  </div>

                  <div className="min-w-0">
                    <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      {item.eyebrow ?? `Step ${item.number}`}
                    </div>
                    <motion.h3
                      className="text-2xl font-medium tracking-tight"
                      animate={{ x: isActive ? 4 : 0 }}
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    >
                      {item.title}
                    </motion.h3>
                  </div>

                  <div className="ml-auto flex items-center gap-3">
                    <motion.div
                      className="flex h-8 w-8 items-center justify-center text-foreground"
                      animate={{ rotate: isActive ? 90 : 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </motion.div>
                  </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 h-px bg-border" />
                <motion.div
                  className="absolute bottom-0 left-0 h-px origin-left bg-foreground"
                  initial={false}
                  animate={{ scaleX: isActive ? 1 : 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              </motion.button>

              {showContent ? (
                <AnimatePresence mode="wait">
                  {isActive ? (
                    <motion.div
                      id={panelId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{
                        height: "auto",
                        opacity: 1,
                        transition: {
                          height: { type: "spring", stiffness: 300, damping: 30 },
                          opacity: { duration: 0.2, delay: 0.1 },
                        },
                      }}
                      exit={{
                        height: 0,
                        opacity: 0,
                        transition: {
                          height: { type: "spring", stiffness: 300, damping: 30 },
                          opacity: { duration: 0.1 },
                        },
                      }}
                      className="overflow-hidden"
                    >
                      <motion.p
                        className="py-6 pl-16 pr-12 leading-relaxed text-muted-foreground"
                        initial={{ y: -10 }}
                        animate={{ y: 0 }}
                        exit={{ y: -10 }}
                        transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      >
                        {item.content}
                      </motion.p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
