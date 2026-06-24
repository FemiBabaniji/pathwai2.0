import { cn } from "@/lib/utils";

export function InlineDots({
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
