"use client";

import type { ReactNode } from "react";
import type { OpenToCardPrimitiveData } from "@/lib/accelerator/open-to-card-primitives";

type OpenToCardProps = {
  accessory?: ReactNode;
  autoFocus?: boolean;
  card: OpenToCardPrimitiveData;
  editing?: boolean;
  onClick?: (() => void) | null;
  onLabelChange?: ((value: string) => void) | null;
  placeholder?: string;
  variant?: "compact" | "feature";
};

function CompactOpenToCard({
  accessory,
  autoFocus = false,
  card,
  editing = false,
  onClick = null,
  onLabelChange = null,
  placeholder = "New intro lane",
}: Omit<OpenToCardProps, "variant">) {
  const content = (
    <>
      <span className="min-w-0">
        {editing ? (
          <input
            value={card.label}
            onChange={(event) => onLabelChange?.(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            autoFocus={autoFocus}
            className="w-full bg-transparent text-[15px] font-semibold leading-[1.3] outline-none placeholder:text-[var(--color-bfn-ink-4)]"
            style={{ color: "var(--color-bfn-ink)" }}
          />
        ) : (
          <span className="block text-[15px] font-semibold leading-[1.3]" style={{ color: "var(--color-bfn-ink)" }}>
            {card.label}
          </span>
        )}
        <span className="mt-2 block text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
          {card.description}
        </span>
      </span>
      {accessory ? <span className="self-start pt-0.5">{accessory}</span> : null}
    </>
  );

  const surfaceClassName = "grid min-h-[88px] w-full grid-cols-[1fr_auto] gap-4 rounded-[14px] border bg-[var(--color-bfn-surface)] px-5 py-4 text-left shadow-[0_10px_26px_rgba(27,27,24,0.045)]";
  const surfaceStyle = { borderColor: "var(--color-bfn-line-2)" };

  if (editing || !onClick) {
    return (
      <div
        className={surfaceClassName}
        style={surfaceStyle}
      >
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

function FeatureOpenToCard({
  accessory,
  card,
  onClick = null,
}: Omit<OpenToCardProps, "variant" | "editing" | "onLabelChange" | "autoFocus" | "placeholder">) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 pr-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B9099]">
          {card.label}
        </div>
        {accessory ? <span className="shrink-0">{accessory}</span> : null}
      </div>

      <div
        className="max-w-[28ch] text-[15px] font-medium leading-[1.25] tracking-[-0.015em] text-[#111318]"
        style={{
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 2,
          overflow: "hidden",
        }}
      >
        {card.description}
      </div>
    </>
  );

  if (!onClick) {
    return (
      <div className="flex min-h-[96px] w-full min-w-0 flex-col justify-between gap-3 rounded-[16px] border border-[#E1E4EA] bg-white px-4 py-4 text-left shadow-[0_8px_24px_rgba(15,23,42,0.02)]">
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-[96px] w-full min-w-0 flex-col justify-between gap-3 rounded-[16px] border border-[#E1E4EA] bg-white px-4 py-4 text-left shadow-[0_8px_24px_rgba(15,23,42,0.02)] transition duration-150 hover:border-[#D5D9E1] hover:bg-[#FCFDFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111215]/10"
    >
      {content}
    </button>
  );
}

export function OpenToCard({
  variant = "feature",
  ...props
}: OpenToCardProps) {
  if (variant === "compact") {
    return <CompactOpenToCard {...props} />;
  }

  return <FeatureOpenToCard {...props} />;
}
