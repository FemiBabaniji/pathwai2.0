"use client";

import { Sparkles } from "lucide-react";
import { AskAnswerBlocks } from "./AskAnswerBlocks";
import { AskMobileArtifact } from "./AskMobileArtifact";
import { AskMobileTracePanel } from "./AskMobileTracePanel";
import { type AcceleratorAskController } from "./useAcceleratorAskController";

export function AskMobileLiveView({ controller }: { controller: AcceleratorAskController }) {
  const { liveRun } = controller;
  if (!liveRun) return null;

  const traceItems = controller.liveVisibleSteps.map((step, index) => ({
    countLabel: controller.mobileLiveStepViews[index]?.countLabel ?? null,
    detail: controller.mobileLiveStepViews[index]?.detail ?? null,
    label: controller.mobileLiveStepViews[index]?.label ?? step.label,
    statusClassName: step.status === "done" ? "text-[#1F7A4D]" : step.status === "active" ? "text-[var(--color-ai-highlight-accent)]" : "text-[#46443E]",
  }));

  return (
    <div>
      <h1 className="text-[21px] font-semibold leading-[1.3] tracking-[-0.018em] text-[#1B1B18]">{liveRun.questionText}</h1>
      {controller.showMobileLiveMeta ? (
        <div className="mt-[6px] flex flex-wrap items-center gap-2 text-[11.5px] text-[#87857C]">
          <span className="inline-flex items-center gap-[5px]"><span className="inline-block h-[5px] w-[5px] rounded-full bg-[#1F7A4D]" />{`Answered in ${controller.liveAnsweredSeconds}s`}</span>
          {controller.liveScopeLabel ? <><span className="text-[#B6B3A8]">·</span><span>Across <strong className="font-medium text-[#46443E]">{controller.liveScopeLabel}</strong></span></> : null}
        </div>
      ) : null}
      {controller.showMobileThinkingOrb ? (
        <div className="mt-[18px] rounded-[14px] border border-[rgba(91,63,204,0.15)] bg-[linear-gradient(135deg,rgba(91,63,204,0.06),rgba(199,125,255,0.04))] px-4 py-[14px]">
          <div className="flex items-center gap-3">
            <div className="relative h-[26px] w-[26px] shrink-0">
              <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_30%,var(--color-ai-highlight-accent),#7B5BE0)] opacity-60 blur-[6px]" />
              <span className="absolute inset-0 animate-pulse rounded-full bg-[radial-gradient(circle_at_30%_30%,#7B5BE0,var(--color-ai-highlight-accent))]" />
            </div>
            <div className="min-w-0 flex-1 text-[13px] text-[#46443E]">
              <div><span className="font-semibold text-[var(--color-ai-highlight-accent)]">Thinking</span>{" "}· grounding in your data</div>
              <div className="mt-[2px] text-[12px] text-[#87857C]">{`${controller.liveThinkingStage}…`}</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-[18px]">
          <AskMobileTracePanel collapsed={controller.stepsCollapsed} itemCount={controller.liveVisibleSteps.length} items={traceItems} onToggle={() => controller.setStepsCollapsed((current) => !current)} title="Reasoning" />
        </div>
      )}
      {liveRun.blocks.length > 0 ? (
        <div className="mt-5 space-y-[14px] text-[15px] leading-[1.65] text-[#1B1B18]">
          <AskAnswerBlocks blocks={liveRun.blocks} citationNumbers={controller.liveCitationNumberById} headingClassName="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]" paragraphClassName="" pillClassName="ml-1 inline-flex h-[18px] items-center rounded-[4px] bg-[var(--color-ai-highlight-soft)] px-[6px] text-[11px] font-semibold text-[var(--color-ai-highlight-accent)]" />
        </div>
      ) : null}
      {liveRun.artifacts.length > 0 ? <div className="mt-4 space-y-[14px]">{liveRun.artifacts.map((artifact, index) => <AskMobileArtifact key={`${artifact.kind}:${index}`} artifact={artifact} />)}</div> : null}
      {liveRun.blocks.length === 0 && liveRun.artifacts.length === 0 ? <Sparkles className="sr-only" /> : null}
    </div>
  );
}
