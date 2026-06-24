"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { cn } from "@/lib/utils";

export function InlineCardInput({
  ariaLabel,
  autoFocus = false,
  className,
  focusTargetRef,
  multiline = false,
  onChange,
  placeholder,
  value,
}: {
  ariaLabel: string;
  autoFocus?: boolean;
  className?: string;
  focusTargetRef?: MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  multiline?: boolean;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!multiline || !textareaRef.current) return;
    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${Math.max(textareaRef.current.scrollHeight, 32)}px`;
  }, [multiline, value]);

  if (multiline) {
    return (
      <textarea
        ref={(node) => {
          textareaRef.current = node;
          if (focusTargetRef) {
            focusTargetRef.current = node;
          }
        }}
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        className={cn(
          "block min-h-[56px] w-full resize-none overflow-hidden rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-[#FCFCFA] px-3 py-2.5 text-[13px] font-[inherit] leading-[1.5] tracking-[inherit] text-[#1B1B18] outline-none transition focus:border-[var(--color-ai-highlight-accent,#5B3FCC)] focus:bg-white placeholder:text-[#B6B3A8]",
          className,
        )}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={1}
        value={value}
      />
    );
  }

  return (
    <input
      ref={(node) => {
        if (focusTargetRef) {
          focusTargetRef.current = node;
        }
      }}
      aria-label={ariaLabel}
      autoFocus={autoFocus}
      className={cn(
        "block min-h-[42px] min-w-0 w-full rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-[#FCFCFA] px-3 py-2 text-[13px] font-[inherit] tracking-[inherit] text-[#1B1B18] outline-none transition focus:border-[var(--color-ai-highlight-accent,#5B3FCC)] focus:bg-white placeholder:text-[#B6B3A8]",
        className,
      )}
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      value={value}
    />
  );
}
