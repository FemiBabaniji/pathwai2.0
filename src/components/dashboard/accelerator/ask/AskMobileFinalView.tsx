"use client";

import { Clock3 } from "lucide-react";
import { AskActionChip } from "./AskActionChip";
import { AskAnswerBlocks } from "./AskAnswerBlocks";
import { AskMobileActionIcon } from "./AskMobileActionIcon";
import { AskMobileArtifact } from "./AskMobileArtifact";
import { AskMobileConfidencePill } from "./AskMobileConfidencePill";
import { AskMobileTracePanel } from "./AskMobileTracePanel";
import type { AcceleratorAskController } from "./useAcceleratorAskController";

export function AskMobileFinalView({ controller }: { controller: AcceleratorAskController }) {
  const finalAnswer = controller.activeAnswer;
  if (!finalAnswer) return null;

  const traceItems = controller.finalTraceSteps.map((step, index) => ({
    countLabel: controller.mobileFinalTraceViews[index]?.countLabel ?? null,
    detail: controller.mobileFinalTraceViews[index]?.detail ?? null,
    label: controller.mobileFinalTraceViews[index]?.label ?? step.label,
    statusClassName: "text-[#46443E]",
  }));

  return (
    <div>
      <h1 className="text-[21px] font-semibold leading-[1.3] tracking-[-0.018em] text-[#1B1B18]">{controller.displayQuestion}</h1>
      <div className="mt-[6px] flex flex-wrap items-center gap-2 text-[11.5px] text-[#87857C]">
        <span className="inline-flex items-center gap-[5px]"><Clock3 className="h-3.5 w-3.5 text-[#1F7A4D]" strokeWidth={1.8} />{controller.finalLatencySeconds ? `Answered in ${controller.finalLatencySeconds}s` : finalAnswer.freshness.label}</span>
        {controller.finalScopeLabel ? <><span className="text-[#B6B3A8]">·</span><span>Across <strong className="font-medium text-[#46443E]">{controller.finalScopeLabel}</strong></span></> : null}
        <span className="text-[#B6B3A8]">·</span>
        <AskMobileConfidencePill label={finalAnswer.confidence.label} />
      </div>
      <div className="mt-[18px]">
        <AskMobileTracePanel collapsed={controller.stepsCollapsed} itemCount={controller.finalTraceSteps.length} items={traceItems} onToggle={() => controller.setStepsCollapsed((current) => !current)} title="Reasoning" />
      </div>
      <div className="mt-5 space-y-[14px] text-[15px] leading-[1.65] text-[#1B1B18]">
        <AskAnswerBlocks blocks={finalAnswer.blocks} citationLookup={controller.citationLookupById} citationNumbers={controller.citationNumberById} headingClassName="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]" paragraphClassName="" pillClassName="ml-1 inline-flex h-[18px] items-center rounded-[4px] bg-[var(--color-ai-highlight-soft)] px-[6px] text-[11px] font-semibold text-[var(--color-ai-highlight-accent)]" />
      </div>
      {finalAnswer.artifacts.length > 0 ? <div className="mt-[14px] space-y-[14px]">{finalAnswer.artifacts.map((artifact, index) => <AskMobileArtifact key={`${artifact.kind}:${index}`} artifact={artifact} />)}</div> : null}
      {finalAnswer.actions.length > 0 ? (
        <div className="mt-6">
          <div className="mb-[10px] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]">Take action</div>
          <div className="flex flex-wrap gap-[6px]">
            {finalAnswer.actions.map((action) => <AskActionChip key={action.id} action={action} icon={<AskMobileActionIcon label={action.label} />} className="inline-flex items-center gap-[6px] rounded-full border border-dashed border-[rgba(27,27,24,0.22)] bg-white px-[13px] py-2 text-[12.5px] font-medium text-[#46443E] transition active:scale-[0.95] active:bg-[#F1F0EC] disabled:cursor-not-allowed disabled:opacity-55" invokingActionId={controller.invokingActionId} onInvoke={(nextAction) => void controller.runAskAction(nextAction)} />)}
          </div>
        </div>
      ) : null}
    </div>
  );
}
