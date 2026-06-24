"use client";

import type { ReactNode } from "react";
import type { ProgramGoalCardPrimitiveData } from "@/lib/accelerator/program-goal-card-primitives";

type ProgramGoalCardProps = {
  accessory?: ReactNode;
  autoFocus?: boolean;
  card: ProgramGoalCardPrimitiveData;
  editing?: boolean;
  index: number;
  onClick?: (() => void) | null;
  onLabelChange?: ((value: string) => void) | null;
  onTargetChange?: ((value: string) => void) | null;
  labelPlaceholder?: string;
  targetPlaceholder?: string;
};

export function ProgramGoalCard({
  accessory,
  autoFocus = false,
  card,
  editing = false,
  index,
  onClick = null,
  onLabelChange = null,
  onTargetChange = null,
  labelPlaceholder = "Goal title",
  targetPlaceholder = "Next target",
}: ProgramGoalCardProps) {
  const content = (
    <>
      <span
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full border text-[12px] font-semibold"
        style={{
          background: "var(--color-bfn-surface-alt)",
          borderColor: "var(--color-bfn-line)",
          color: "var(--color-bfn-ink-3)",
        }}
      >
        {index + 1}
      </span>

      <span className="min-w-0">
        {editing ? (
          <input
            value={card.label}
            onChange={(event) => onLabelChange?.(event.target.value)}
            placeholder={labelPlaceholder}
            aria-label={labelPlaceholder}
            autoFocus={autoFocus}
            className="w-full bg-transparent text-[15px] font-semibold leading-[1.3] outline-none placeholder:text-[var(--color-bfn-ink-4)]"
            style={{ color: "var(--color-bfn-ink)" }}
          />
        ) : (
          <span className="block text-[15px] font-semibold leading-[1.3]" style={{ color: "var(--color-bfn-ink)" }}>
            {card.label || "Untitled goal"}
          </span>
        )}

        {editing ? (
          <input
            value={card.target}
            onChange={(event) => onTargetChange?.(event.target.value)}
            placeholder={targetPlaceholder}
            aria-label={targetPlaceholder}
            className="mt-2 w-full bg-transparent text-[12.5px] leading-[1.55] outline-none placeholder:text-[var(--color-bfn-ink-4)]"
            style={{ color: "var(--color-bfn-ink-3)" }}
          />
        ) : (
          <span className="mt-2 block text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {card.target || "Target pending"}
          </span>
        )}

      </span>

      {accessory ? <span className="self-start pt-0.5">{accessory}</span> : null}
    </>
  );

  const surfaceClassName = "grid min-h-[112px] w-full grid-cols-[36px_1fr_auto] gap-4 rounded-[14px] border bg-[var(--color-bfn-surface)] px-5 py-4 text-left shadow-[0_10px_26px_rgba(27,27,24,0.045)]";
  const surfaceStyle = { borderColor: "var(--color-bfn-line-2)" };

  if (editing || !onClick) {
    return (
      <div className={surfaceClassName} style={surfaceStyle}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${surfaceClassName} transition duration-150 hover:-translate-y-[1px] hover:bg-[var(--color-bfn-surface-alt)] hover:shadow-[0_14px_30px_rgba(27,27,24,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/5`}
      style={surfaceStyle}
    >
      {content}
    </button>
  );
}
