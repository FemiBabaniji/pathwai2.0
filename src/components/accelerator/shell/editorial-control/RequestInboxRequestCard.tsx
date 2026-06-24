"use client";

import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PortfolioFounderRequest } from "@/lib/accelerator/portfolio";
import {
  duePillClassName,
  type RequestCardModel,
} from "./request-inbox-model";
import { formatRequestDate } from "./utils";

export function RequestInboxRequestCard({
  entry,
  onOpen,
}: {
  entry: RequestCardModel;
  onOpen: (request: PortfolioFounderRequest) => void;
}) {
  const dueText = entry.dueLabel ?? (entry.request.dueAt ? `Due ${formatRequestDate(entry.request.dueAt)}` : null);
  const metaParts = [
    entry.progressLabel,
    entry.kindLabel,
    entry.questionCount > 0 ? `${entry.questionCount} ${entry.questionCount === 1 ? "block" : "blocks"}` : null,
    entry.requiredCount > 0 ? `${entry.requiredCount} required` : null,
    entry.cadenceLabel,
  ].filter((part): part is string => Boolean(part));

  return (
    <button
      type="button"
      onClick={() => onOpen(entry.request)}
      className={cn(
        "group w-full rounded-[8px] border bg-[var(--color-bfn-surface)] px-3 py-3 text-left transition hover:border-[var(--color-bfn-line-2)] hover:bg-[var(--color-bfn-surface-alt)]",
        entry.emphasis === "active"
          ? "border-[rgba(91,63,204,0.16)] shadow-[inset_2px_0_0_rgba(91,63,204,0.5)]"
          : "border-[var(--color-bfn-line)]",
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <div className={cn(
          "mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full",
          entry.displayStatus === "review_needed"
            ? "bg-[var(--color-bfn-magic)]"
            : entry.displayStatus === "in_progress"
              ? "bg-[var(--color-bfn-ok)]"
              : "bg-[var(--color-bfn-line-3)]",
        )} />

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate text-[11.5px] font-medium text-[var(--color-bfn-ink-3)]">
              {entry.sourceLabel}
            </span>
            {dueText ? (
              <span className={cn(
                "ml-auto inline-flex shrink-0 rounded-full border px-1.5 py-[1px] text-[10px] font-medium",
                duePillClassName(entry.dueLabel),
              )}>
                {dueText}
              </span>
            ) : null}
          </div>

          <div className="mt-1 flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className="line-clamp-2 text-[13px] font-medium leading-[1.35] text-[var(--color-bfn-ink)]">
                {entry.title}
              </div>
              {entry.description ? (
                <div className="mt-1 line-clamp-2 text-[11.5px] leading-[1.45] text-[var(--color-bfn-ink-3)]">
                  {entry.description}
                </div>
              ) : null}
            </div>

            <span className="mt-[2px] shrink-0 text-[var(--color-bfn-ink-4)]">
              <ArrowRight size={12} strokeWidth={1.8} className="transition group-hover:text-[var(--color-bfn-magic)]" />
            </span>
          </div>

          {metaParts.length > 0 ? (
            <div className="mt-2 truncate text-[10.5px] leading-[1.4] text-[var(--color-bfn-ink-3)]">
              {metaParts.join(" · ")}
            </div>
          ) : null}
        </div>
      </div>
    </button>
  );
}
