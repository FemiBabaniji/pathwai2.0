import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SkeletonSurface({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={cn("rounded-[18px] border border-[rgba(27,27,24,0.08)] bg-white", className)}
    >
      {children}
    </div>
  );
}

export function SkeletonBlock({
  className,
}: {
  className?: string;
}) {
  return <div className={cn("bfn-loading-skeleton rounded-[6px] bg-[#F6F5F2]", className)} />;
}

export function SkeletonLine({
  className,
}: {
  className?: string;
}) {
  return <SkeletonBlock className={cn("h-3", className)} />;
}

export function SkeletonCircle({
  className,
}: {
  className?: string;
}) {
  return <SkeletonBlock className={cn("h-6 w-6 rounded-full", className)} />;
}
