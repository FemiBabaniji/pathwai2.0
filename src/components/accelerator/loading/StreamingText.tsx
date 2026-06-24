"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import type { AskAnswerBlock } from "@/lib/accelerator/ask/types";
import { cn } from "@/lib/utils";

type WordState = {
  complete: boolean;
  count: number;
};

function splitWords(value: string) {
  return value.trim().split(/\s+/).filter(Boolean);
}

export function StreamingText({
  blocks,
  className,
  label = "AI is thinking",
  streaming,
}: {
  blocks: readonly AskAnswerBlock[];
  className?: string;
  label?: string;
  streaming: boolean;
}) {
  const normalizedBlocks = useMemo(() => blocks.map((block) => ({
    kind: block.kind,
    text: block.text,
    words: splitWords(block.text),
  })), [blocks]);
  const [visible, setVisible] = useState<WordState[]>([]);
  const visibleRef = useRef<WordState[]>([]);

  useEffect(() => {
    let cancelled = false;

    const nextVisible = normalizedBlocks.map((block, index) => {
      const current = visibleRef.current[index];
      if (current) {
        return {
          complete: current.complete || current.count >= block.words.length,
          count: Math.min(current.count, block.words.length),
        };
      }

      return {
        complete: false,
        count: 0,
      };
    });

    visibleRef.current = nextVisible;
    setVisible(nextVisible);

    const reveal = async () => {
      for (let blockIndex = 0; blockIndex < normalizedBlocks.length; blockIndex += 1) {
        const block = normalizedBlocks[blockIndex];
        let currentCount = visibleRef.current[blockIndex]?.count ?? 0;
        while (!cancelled && currentCount < block.words.length) {
          currentCount += 1;
          visibleRef.current = visibleRef.current.map((entry, entryIndex) => (
            entryIndex === blockIndex
              ? {
                  complete: currentCount >= block.words.length,
                  count: currentCount,
                }
              : entry
          ));
          setVisible([...visibleRef.current]);
          await new Promise((resolve) => {
            window.setTimeout(resolve, 45 + Math.random() * 55);
          });
        }
      }
    };

    void reveal();

    return () => {
      cancelled = true;
    };
  }, [normalizedBlocks]);

  const hasVisibleText = visible.some((entry) => entry.count > 0);

  return (
    <div className={cn("rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white px-[22px] py-5", className)}>
      <div className="mb-3 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
        <Sparkles
          className="bfn-loading-orb-spin h-[11px] w-[11px]"
          strokeWidth={1.6}
          style={{ color: "var(--color-ai-highlight-accent, #5B3FCC)" }}
        />
        {label}
      </div>
      <div className="space-y-3 text-[14px] leading-[1.7] text-[#1B1B18]">
        {normalizedBlocks.map((block, index) => {
          const count = visible[index]?.count ?? 0;
          const text = block.words.slice(0, count).join(" ");
          const isLastVisibleBlock = index === normalizedBlocks.length - 1;
          const showCursor = streaming && isLastVisibleBlock && (count > 0 || !hasVisibleText);

          if (!text && !showCursor) return null;

          if (block.kind === "heading") {
            return (
              <h3 key={`block:${index}`} className="text-[13px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                {text}
                {showCursor ? <span className="bfn-loading-cursor ml-1 inline-block align-[-2px]" /> : null}
              </h3>
            );
          }

          return (
            <p key={`block:${index}`}>
              {text}
              {showCursor ? <span className="bfn-loading-cursor ml-1 inline-block align-[-2px]" /> : null}
            </p>
          );
        })}
        {!hasVisibleText && streaming ? (
          <p>
            <span className="bfn-loading-cursor inline-block align-[-2px]" />
          </p>
        ) : null}
      </div>
    </div>
  );
}
