"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export function PortalInlineDots({
  className,
  label,
}: {
  className?: string;
  label?: string | null;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} role="status" aria-live="polite">
      <span className="bfn-loading-inline-dots">
        <i />
        <i />
        <i />
      </span>
      {label ? <span>{label}</span> : null}
    </span>
  );
}

const DEFAULT_WORDS = [
  "Loading workspace…",
  "Syncing founders…",
  "Loading mentors…",
  "Almost ready…",
] as const;

export function PortalSplashLoader({
  className,
  mark = "B",
  title = "BFN Incubator",
  variant = "ambient",
  words = DEFAULT_WORDS,
}: {
  className?: string;
  mark?: string;
  title?: string;
  variant?: "default" | "ambient";
  words?: readonly string[];
}) {
  const safeWords = useMemo(() => (
    words.length > 0 ? words : DEFAULT_WORDS
  ), [words]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (safeWords.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % safeWords.length);
    }, 1800);
    return () => {
      window.clearInterval(timer);
    };
  }, [safeWords]);

  return (
    <div
      className={cn(
        "relative grid min-h-[280px] place-items-center overflow-hidden bg-[#FBFBFA] px-6 py-10",
        variant === "ambient" && "bg-[radial-gradient(circle_at_top,#F2EEE6_0%,#F8F5EE_28%,#FBFBFA_62%,#FBFBFA_100%)]",
        className,
      )}
    >
      {variant === "ambient" ? (
        <>
          <div className="bfn-loading-dot-grid absolute inset-0" />
          <div className="absolute inset-x-0 top-0 h-[280px] bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.9)_0%,rgba(255,255,255,0)_72%)]" />
        </>
      ) : null}

      <div className="relative z-[1] flex flex-col items-center text-center">
        <div className="relative mb-6">
          {variant === "ambient" ? (
            <div className="bfn-loading-logo-breathe absolute inset-[-12px] rounded-[24px]" />
          ) : null}
          <div
            className={cn(
              "grid place-items-center bg-[#1B1B18] text-[24px] font-[550] tracking-[-0.02em] text-white",
              variant === "ambient"
                ? "bfn-loading-mark-float relative h-20 w-20 rounded-[22px] shadow-[0_22px_50px_rgba(27,27,24,0.16)]"
                : "bfn-loading-logo-breathe relative h-14 w-14 rounded-[12px]",
            )}
          >
            {mark.slice(0, 1)}
          </div>
        </div>
        <div className={cn(
          "font-medium tracking-[-0.01em] text-[#1B1B18]",
          variant === "ambient" ? "text-[30px]" : "text-[14px]",
        )}>
          {title}
        </div>
        <div className={cn(
          "mt-2 min-h-[18px] text-center text-[#87857C]",
          variant === "ambient" ? "text-[14px]" : "text-[12px]",
        )}>
          <span className="bfn-loading-word-fade inline-block">{safeWords[index] ?? safeWords[0]}</span>
        </div>
        {variant === "ambient" ? (
          <div className="mt-10 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#A39E94]">
            <span className="bfn-loading-live-dot h-[6px] w-[6px] rounded-full bg-[#5B3FCC]" />
            Loading patterns
          </div>
        ) : null}
      </div>
    </div>
  );
}
