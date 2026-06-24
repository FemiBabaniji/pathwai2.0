import type { ReactNode } from "react";
import { ArrowUpToLine } from "lucide-react";
import { cn } from "@/lib/utils";

function clampPercent(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function DeterminateProgressCard({
  className,
  icon,
  metaLeft,
  metaRight,
  percent,
  status,
  subtitle,
  title,
  tone = "magic",
}: {
  className?: string;
  icon?: ReactNode;
  metaLeft?: string | null;
  metaRight?: string | null;
  percent: number;
  status: string;
  subtitle?: string | null;
  title: string;
  tone?: "ink" | "magic" | "success";
}) {
  const resolvedPercent = clampPercent(percent);
  const fillColor = tone === "success"
    ? "#1F7A4D"
    : tone === "magic"
      ? "var(--color-ai-highlight-accent, #5B3FCC)"
      : "#1B1B18";
  const dotColor = tone === "success"
    ? "#1F7A4D"
    : tone === "magic"
      ? "var(--color-ai-highlight-accent, #5B3FCC)"
      : "#5B3FCC";

  return (
    <div className={cn("rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white p-6 shadow-[0_1px_2px_rgba(27,27,24,0.02),0_6px_22px_rgba(27,27,24,0.04)]", className)}>
      <div className="mb-[14px] flex items-center gap-3">
        <div
          className="grid h-7 w-7 shrink-0 place-items-center rounded-[7px]"
          style={{
            background: tone === "magic"
              ? "var(--color-ai-highlight-soft, rgba(91,63,204,0.09))"
              : "#F0EDFB",
            color: tone === "magic"
              ? "var(--color-ai-highlight-accent, #5B3FCC)"
              : "#5B3FCC",
          }}
        >
          {icon ?? <ArrowUpToLine className="h-[13px] w-[13px]" strokeWidth={1.6} />}
        </div>
        <div className="min-w-0">
          <div className="text-[13.5px] font-medium text-[#1B1B18]">{title}</div>
          {subtitle ? <div className="text-[11.5px] text-[#87857C]">{subtitle}</div> : null}
        </div>
        <span className="ml-auto text-[14px] font-medium text-[#1B1B18] [font-variant-numeric:tabular-nums]">
          {resolvedPercent}%
        </span>
      </div>
      <div className="mb-3 h-1 overflow-hidden rounded-full bg-[#F6F5F2]">
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{
            background: fillColor,
            width: `${resolvedPercent}%`,
          }}
        />
      </div>
      <div className="flex items-center gap-1.5 text-[12px] leading-[1.5] text-[#46443E]">
        <span
          className="bfn-loading-live-dot h-[5px] w-[5px] rounded-full"
          style={{ background: dotColor }}
        />
        <span>{status}</span>
      </div>
      {metaLeft || metaRight ? (
        <div className="mt-3 flex items-center gap-3 border-t border-[rgba(27,27,24,0.08)] pt-3 text-[11.5px] text-[#87857C]">
          {metaLeft ? <span>{metaLeft}</span> : null}
          {metaLeft && metaRight ? <span className="text-[#B6B3A8]">·</span> : null}
          {metaRight ? <span>{metaRight}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
