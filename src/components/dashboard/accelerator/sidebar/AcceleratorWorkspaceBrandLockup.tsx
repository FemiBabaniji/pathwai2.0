import type { ReactNode } from "react";

function buildInitials(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "B";
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function AcceleratorWorkspaceBrandLockup({
  className = "",
  subtitle = null,
  title,
}: {
  className?: string;
  subtitle?: ReactNode;
  title: string;
}) {
  return (
    <div className={`flex min-w-0 items-center gap-[10px] ${className}`.trim()}>
      <div className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[6px] bg-[#1B1B18] text-[12px] font-[550] text-white">
        {buildInitials(title).slice(0, 1)}
      </div>
      <div className="min-w-0">
        <div className="truncate text-[13px] font-medium text-[#1B1B18]">{title}</div>
        {subtitle ? (
          <div className="truncate text-[11px] text-[#87857C]">
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}
