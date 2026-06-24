"use client";

import { cn } from "@/lib/utils";
import { useBfnLoadingController } from "./bfn-loading-controller";

export function RouteProgressStrip({
  active,
  className,
  fixed = true,
  tone,
}: {
  active?: boolean;
  className?: string;
  fixed?: boolean;
  tone?: "ink" | "magic";
}) {
  const loading = useBfnLoadingController();
  const resolvedActive = active ?? loading.route.active;
  const resolvedTone = tone ?? loading.route.tone;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none left-0 right-0 top-0 z-[70] h-[2px] overflow-hidden transition-opacity duration-120",
        fixed ? "fixed" : "absolute",
        resolvedActive ? "opacity-100" : "opacity-0",
        className,
      )}
    >
      <div
        className="bfn-loading-route-indeterminate absolute bottom-0 left-0 h-full w-[30%] rounded-r-full"
        style={{
          backgroundColor: resolvedTone === "magic"
            ? "var(--color-ai-highlight-accent, #5B3FCC)"
            : "#1B1B18",
        }}
      />
    </div>
  );
}
