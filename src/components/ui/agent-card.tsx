"use client";

import { ChevronDown, Pause, Play } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useId, useState } from "react";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { cn } from "@/lib/utils";

const PROGRESS_SEGMENTS = 40;
const WORKING_DOT_COUNT = 9;

export type AgentCostItem = {
  id: string;
  label: string;
  category: string;
  pricePerHour: number;
};

export type AgentFunctionItem = {
  id: string;
  label: string;
  description: string;
};

export type AgentCardProps = {
  title?: string;
  description?: string | null;
  usedHours?: number;
  totalHours?: number;
  resetLabel?: string;
  costItems?: AgentCostItem[];
  functionItems?: AgentFunctionItem[];
  defaultWorking?: boolean;
  defaultExpanded?: boolean;
  detailsLabel?: string;
  detailsValueLabel?: string;
  showWorkingToggle?: boolean;
  onFunctionSelect?: (functionId: string) => void;
};

const DEFAULT_COST_ITEMS: AgentCostItem[] = [
  {
    id: "claude-opus",
    label: "Claude Opus 4.6",
    category: "Model",
    pricePerHour: 0.82,
  },
  {
    id: "medium-instance",
    label: "Medium Instance",
    category: "Infrastructure",
    pricePerHour: 0.3,
  },
  {
    id: "voice-image",
    label: "Voice and Image",
    category: "Multimedia Add-On",
    pricePerHour: 0.14,
  },
];

const workingDotIndexes = Array.from(
  { length: WORKING_DOT_COUNT },
  (_, index) => index,
);

const progressSegmentIndexes = Array.from(
  { length: PROGRESS_SEGMENTS },
  (_, index) => index,
);

const dotGridVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
  exit: {
    opacity: 0,
    transition: { staggerChildren: 0.02, staggerDirection: -1 },
  },
};

const dotVariants = {
  hidden: { opacity: 0, scale: 0 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 500, damping: 22 },
  },
  exit: { opacity: 0, scale: 0, transition: { duration: 0.08 } },
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

function DotGrid({ isWorking }: { isWorking: boolean }) {
  return (
    <motion.div
      className="grid w-fit grid-cols-3 gap-0.5"
      variants={dotGridVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      {workingDotIndexes.map((index) => (
        <motion.span
          key={index}
          variants={dotVariants}
          className={cn(
            "block h-1 w-1",
            isWorking
              ? "bg-[#2d241b] agent-dot--pulse"
              : "bg-muted-foreground/60",
          )}
          style={isWorking ? { animationDelay: `${index * 0.08}s` } : undefined}
        />
      ))}
    </motion.div>
  );
}

type ProgressDotsProps = {
  filledSegments: number;
};

function ProgressDots({ filledSegments }: ProgressDotsProps) {
  return (
    <div className="flex w-full items-center gap-0.5" aria-hidden="true">
      {progressSegmentIndexes.map((index) => (
        <span
          key={index}
          className={cn(
            "block h-1.5 min-w-0 flex-1 rounded-full",
            index < filledSegments ? "bg-[#2d241b]" : "bg-[#ece6df]",
          )}
        />
      ))}
    </div>
  );
}

function WorkingLoader() {
  return (
    <motion.span
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="flex h-7 items-center rounded-l-[6px] border-y border-l border-[#e6dbcf] bg-[#f8f1e8] px-1.5"
    >
      <AnimatedShinyText className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium">
        Working...
      </AnimatedShinyText>
    </motion.span>
  );
}

export default function AgentCard({
  title = "Customer Support Agent",
  description = "Monthly active processing time.",
  usedHours = 162,
  totalHours = 320,
  resetLabel = "Resets in 12 days",
  costItems = DEFAULT_COST_ITEMS,
  functionItems,
  defaultWorking = false,
  defaultExpanded = false,
  detailsLabel = "Agent breakdown",
  detailsValueLabel,
  showWorkingToggle = true,
  onFunctionSelect,
}: AgentCardProps) {
  const [isWorking, setIsWorking] = useState(defaultWorking);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const accordionId = useId();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setIsWorking(defaultWorking);
  }, [defaultWorking]);

  const safeTotalHours = Math.max(totalHours, 1);
  const normalizedUsedHours = Math.min(Math.max(usedHours, 0), safeTotalHours);
  const progressRatio = normalizedUsedHours / safeTotalHours;
  const filledSegments = Math.round(progressRatio * PROGRESS_SEGMENTS);
  const totalCostPerHour = costItems.reduce(
    (sum, item) => sum + item.pricePerHour,
    0,
  );
  const hasFunctionItems = Array.isArray(functionItems) && functionItems.length > 0;
  const resolvedDetailsValueLabel = detailsValueLabel
    ?? (hasFunctionItems ? `${functionItems.length} options` : `${formatCurrency(totalCostPerHour)} / h`);

  return (
    <div className="w-full max-w-lg overflow-hidden rounded-xl bg-[#f5eee6] shadow-sm ring-1 ring-[#e4d7c8]/80">
      <div className="rounded-xl border border-[#e4d7c8] bg-[#fffdf9] p-4 shadow-sm shadow-[#2a2119]/[0.04]">
        <div className="mb-1 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {isWorking ? (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                          bounce: 0,
                        }
                  }
                >
                  <DotGrid isWorking={isWorking} />
                </motion.div>
              ) : null}
            </AnimatePresence>
            <motion.h2
              layout="position"
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : {
                      type: "spring",
                      stiffness: 360,
                      damping: 36,
                      mass: 0.5,
                  }
              }
              className="line-clamp-2 text-xl leading-tight font-bold text-[#241d16]"
            >
              {title}
            </motion.h2>
          </div>

          {showWorkingToggle ? (
            <div className="flex shrink-0 items-center">
              <AnimatePresence initial={false}>
                {isWorking ? <WorkingLoader /> : null}
              </AnimatePresence>
              <button
                type="button"
                onClick={() => setIsWorking((value) => !value)}
                className={cn(
                  "flex h-7 w-7 cursor-pointer items-center justify-center border border-[#e4d7c8] bg-[#f8f1e8] text-[#5f5245] transition-all duration-150 hover:bg-[#efe4d7] active:scale-95",
                  isWorking ? "rounded-r-[6px]" : "rounded-[6px]",
                )}
                aria-pressed={isWorking}
                aria-label={isWorking ? "Pause agent" : "Start agent"}
              >
                {isWorking ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {isWorking ? <WorkingLoader /> : null}
            </AnimatePresence>
          )}
        </div>

        {description ? (
          <p className="mb-4 max-w-[32ch] text-xs leading-5 text-[#7f7368]">{description}</p>
        ) : null}

        <div
          role="progressbar"
          aria-label="Monthly active processing time"
          aria-valuemin={0}
          aria-valuemax={safeTotalHours}
          aria-valuenow={normalizedUsedHours}
          aria-valuetext={`${normalizedUsedHours} of ${safeTotalHours} hours used`}
        >
          <ProgressDots filledSegments={filledSegments} />
        </div>

        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#7f7368]">
            {normalizedUsedHours} / {safeTotalHours}h
          </span>
          <span className="max-w-[12rem] text-right text-xs leading-5 text-[#8c8074]">
            {resetLabel}
          </span>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isExpanded ? (
          <motion.div
            id={accordionId}
            key="cost-breakdown"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                    height: {
                      duration: 0.2,
                      ease: [0.4, 0, 0.2, 1],
                    },
                    opacity: { duration: 0.15 },
                  }
            }
            className="overflow-hidden"
          >
            <div className="border-b border-[#e4d7c8]">
              {hasFunctionItems
                ? functionItems.map((item, index) => (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onFunctionSelect?.(item.id);
                        }}
                        className="flex w-full items-start justify-between gap-4 px-5 py-3 text-left transition hover:bg-[#fbf6ef]"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#241d16]">
                            {item.label}
                          </div>
                          <div className="mt-1 text-xs leading-5 text-[#8c8074]">
                            {item.description}
                          </div>
                        </div>
                        <span className="shrink-0 pt-0.5 text-xs font-medium uppercase tracking-[0.16em] text-[#6f6356]">
                          Run
                        </span>
                      </button>
                      {index < functionItems.length - 1 ? (
                        <div className="mx-5 h-px bg-[#e7dbcf]" />
                      ) : null}
                    </div>
                  ))
                : costItems.map((item, index) => (
                    <div key={item.id}>
                      <div className="flex items-center justify-between gap-4 px-5 py-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span className="text-sm font-semibold text-[#241d16]">
                              {item.label}
                            </span>
                            <span className="text-xs text-[#8c8074]">
                              {item.category}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-[#241d16]">
                          {formatCurrency(item.pricePerHour)}{" "}
                          <span className="text-xs font-normal text-[#8c8074]">
                            / h
                          </span>
                        </span>
                      </div>
                      {index < costItems.length - 1 ? (
                        <div className="mx-5 h-px bg-[#e7dbcf]" />
                      ) : null}
                    </div>
                  ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setIsExpanded((value) => !value)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-2 text-[#5f5245] transition-colors duration-150 hover:bg-[#efe4d7]/60"
        aria-expanded={isExpanded}
        aria-controls={accordionId}
      >
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium">
            {detailsLabel}
          </span>
          <ChevronDown
            className={cn(
              "h-3 w-3 transition-transform duration-200",
              isExpanded ? "rotate-180" : "rotate-0",
            )}
            aria-hidden="true"
          />
        </div>
        <span className="shrink-0 text-sm font-semibold text-[#241d16]">
          {resolvedDetailsValueLabel}
        </span>
      </button>
    </div>
  );
}
