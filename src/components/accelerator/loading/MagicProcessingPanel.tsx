import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type MagicProcessingStep = {
  id: string;
  label: string;
  meta?: string | null;
  status: "active" | "done" | "pending";
};

export function MagicProcessingPanel({
  className,
  description,
  steps,
  title,
}: {
  className?: string;
  description?: string | null;
  steps: readonly MagicProcessingStep[];
  title: string;
}) {
  return (
    <div className={cn("grid min-h-[320px] place-items-center px-6 py-10", className)}>
      <div className="flex w-full max-w-[420px] flex-col items-center text-center">
        <div className="relative mb-[18px] h-12 w-12">
          <div
            className="bfn-loading-orb-pulse absolute inset-[-4px] rounded-full border"
            style={{ borderColor: "var(--color-ai-highlight-border, rgba(91,63,204,0.18))" }}
          />
          <Sparkles
            className="bfn-loading-orb-spin h-full w-full"
            strokeWidth={1.4}
            style={{
              color: "var(--color-ai-highlight-accent, #5B3FCC)",
              filter: "drop-shadow(0 0 12px var(--color-ai-highlight-border, rgba(91,63,204,0.18)))",
            }}
          />
        </div>
        <h3 className="text-[16px] font-medium text-[#1B1B18]">{title}</h3>
        {description ? (
          <p className="mt-1 max-w-[42ch] text-[13px] leading-[1.55] text-[#87857C]">{description}</p>
        ) : null}
        <div className="mt-[18px] flex w-full flex-col gap-1 text-left">
          {steps.map((step) => (
            <div
              key={step.id}
              className={cn(
                "flex items-center gap-2 rounded-[6px] px-3 py-1.5 text-[12.5px] transition-all duration-300",
                step.status === "done" && "text-[#46443E]",
                step.status === "active" && "font-medium text-[#1B1B18]",
                step.status === "pending" && "opacity-40 text-[#87857C]",
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full border border-[rgba(27,27,24,0.22)] bg-white transition-all duration-200",
                  step.status === "done" && "border-[#1F7A4D] bg-[#1F7A4D]",
                  step.status === "active" && "bfn-loading-step-pulse",
                )}
                style={step.status === "active"
                  ? {
                      borderColor: "var(--color-ai-highlight-accent, #5B3FCC)",
                      background: "var(--color-ai-highlight-accent, #5B3FCC)",
                    }
                  : undefined}
              />
              <span>{step.label}</span>
              {step.meta ? (
                <span className="ml-auto text-[11px] text-[#B6B3A8] [font-variant-numeric:tabular-nums]">
                  {step.meta}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
