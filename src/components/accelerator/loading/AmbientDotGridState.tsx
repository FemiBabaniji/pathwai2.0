import { cn } from "@/lib/utils";

export function AmbientDotGridState({
  className,
  description,
  mark = "B",
  title,
}: {
  className?: string;
  description?: string | null;
  mark?: string;
  title: string;
}) {
  return (
    <div className={cn("relative grid min-h-[260px] place-items-center overflow-hidden rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-6 py-10", className)}>
      <div className="bfn-loading-dot-grid absolute inset-0" />
      <div className="relative z-[1] text-center">
        <div className="bfn-loading-mark-float mx-auto mb-4 grid h-11 w-11 place-items-center rounded-[10px] bg-[#1B1B18] text-[18px] font-[550] text-white">
          {mark.slice(0, 1)}
        </div>
        <div className="text-[14px] font-medium text-[#1B1B18]">{title}</div>
        {description ? <div className="mt-1 text-[12px] text-[#87857C]">{description}</div> : null}
      </div>
    </div>
  );
}
