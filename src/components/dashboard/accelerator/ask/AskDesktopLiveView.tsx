"use client";

import { Sparkles } from "lucide-react";
import { MagicProcessingPanel, StreamingText } from "@/components/accelerator/loading";
import { specialistCopy } from "./ask-view-utils";
import { AskDesktopTracePanel } from "./AskDesktopTracePanel";
import type { AcceleratorAskController } from "./useAcceleratorAskController";

export function AskDesktopLiveView(props: {
  controller: AcceleratorAskController;
  processingDescription: string;
}) {
  const { controller, processingDescription } = props;
  const { liveRun } = controller;
  if (!liveRun) return null;

  const traceItems = liveRun.steps.map((step) => ({
    countLabel: step.countLabel ?? null,
    detail: step.detail ?? null,
    label: step.label,
    leadingBadge: step.specialist ? specialistCopy(step.specialist) : null,
    statusClassName: step.status === "done" ? "text-[#46443E]" : step.status === "active" ? "text-[#1B1B18]" : "text-[#87857C]",
    toolName: step.toolName ?? null,
  }));

  return (
    <div className="flex-1">
      <h1 className="text-[24px] font-medium tracking-[-0.02em] text-[#1B1B18]">{liveRun.questionText}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-[#87857C]">
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-ai-highlight-border)] bg-[var(--color-ai-highlight-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-ai-highlight-accent)]">
          <Sparkles className="h-3 w-3" strokeWidth={1.8} />
          Live run
        </span>
        <span>·</span>
        <span>Grounded in the current operator snapshot</span>
      </div>
      <AskDesktopTracePanel collapsed={controller.stepsCollapsed} items={traceItems} onToggle={() => controller.setStepsCollapsed((current) => !current)} title="Live trace" />
      {liveRun.blocks.length === 0 ? (
        <div className="mt-6 rounded-[18px] border border-[rgba(27,27,24,0.08)] bg-white">
          <MagicProcessingPanel className="min-h-[360px]" title="Drafting your Ask answer" description={processingDescription} steps={controller.liveMagicSteps} />
        </div>
      ) : (
        <div className="mt-6">
          <StreamingText blocks={liveRun.blocks} streaming={controller.isSubmitting} />
        </div>
      )}
    </div>
  );
}
