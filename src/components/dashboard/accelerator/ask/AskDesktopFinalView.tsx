"use client";

import { Clock3, Sparkles } from "lucide-react";
import { AskActionChip } from "./AskActionChip";
import { AskAnswerBlocks } from "./AskAnswerBlocks";
import { AskCitationList } from "./AskCitationList";
import { AskDesktopArtifact } from "./AskDesktopArtifact";
import { AskDesktopTracePanel } from "./AskDesktopTracePanel";
import {
  confidenceCopy,
  readAgentTraceStep,
  specialistCopy,
  statusTone,
} from "./ask-view-utils";
import type { AcceleratorAskController } from "./useAcceleratorAskController";

export function AskDesktopFinalView({ controller }: { controller: AcceleratorAskController }) {
  const finalAnswer = controller.activeAnswer;
  if (!finalAnswer) return null;

  const traceItems = (finalAnswer.agentTrace?.steps ?? finalAnswer.executionSteps).map((step) => {
    const traceStep = readAgentTraceStep(step);
    return {
      countLabel: step.countLabel ?? null,
      detail: step.detail ?? null,
      label: step.label,
      leadingBadge: traceStep?.specialist ? specialistCopy(traceStep.specialist) : null,
      statusClassName: "text-[#46443E]",
      toolName: traceStep?.toolName ?? null,
    };
  });

  return (
    <div className="flex-1">
      <h1 className="text-[24px] font-medium tracking-[-0.02em] text-[#1B1B18]">{controller.displayQuestion}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-[#87857C]">
        <span className={`inline-flex items-center gap-1 ${statusTone(finalAnswer.status)}`}><Clock3 className="h-3.5 w-3.5" strokeWidth={1.8} />{finalAnswer.freshness.label}</span>
        <span>·</span>
        <span>{finalAnswer.scopeSummary}</span>
        <span>·</span>
        <span>{confidenceCopy(finalAnswer.confidence.label)}</span>
        {finalAnswer.generation?.mode === "llm_fallback" ? <><span>·</span><span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-ai-highlight-border)] bg-[var(--color-ai-highlight-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-ai-highlight-accent)]"><Sparkles className="h-3 w-3" strokeWidth={1.8} />AI-assisted</span></> : null}
        {finalAnswer.generation?.mode === "agentic_reviewed" ? <><span>·</span><span className="inline-flex items-center gap-1 rounded-full border border-[rgba(27,27,24,0.14)] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1B1B18]"><Sparkles className="h-3 w-3 text-[var(--color-ai-highlight-accent)]" strokeWidth={1.8} />Reviewed agent</span></> : null}
      </div>
      <AskDesktopTracePanel collapsed={controller.stepsCollapsed} items={traceItems} onToggle={() => controller.setStepsCollapsed((current) => !current)} routingReason={finalAnswer.agentTrace?.routingReason ?? null} title="Execution trace" />
      <div className="mt-6 space-y-4 text-[15px] leading-7 text-[#1B1B18]">
        <AskAnswerBlocks blocks={finalAnswer.blocks} citationLookup={controller.citationLookupById} citationNumbers={controller.citationNumberById} headingClassName="mb-2 text-[13px] font-medium uppercase tracking-[0.04em] text-[#87857C]" paragraphClassName="" pillClassName="ml-1 inline-flex h-[18px] items-center rounded-[4px] bg-[var(--color-ai-highlight-soft)] px-1.5 text-[11px] font-medium text-[var(--color-ai-highlight-accent)]" />
      </div>
      {finalAnswer.artifacts.length > 0 ? <div className="mt-6 space-y-4">{finalAnswer.artifacts.map((artifact, index) => <AskDesktopArtifact key={`${artifact.kind}:${index}`} artifact={artifact} />)}</div> : null}
      {finalAnswer.actions.length > 0 ? (
        <div className="mt-8">
          <div className="mb-3 text-[13px] font-medium uppercase tracking-[0.04em] text-[#87857C]">Take action</div>
          <div className="flex flex-wrap gap-2">
            {finalAnswer.actions.map((action) => <AskActionChip key={action.id} action={action} className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] transition disabled:cursor-not-allowed disabled:opacity-55 ${action.tone === "primary" ? "border border-[#1B1B18] bg-[#1B1B18] text-white" : "border border-[rgba(27,27,24,0.18)] bg-transparent text-[#46443E] hover:bg-white"}`} invokingActionId={controller.invokingActionId} onInvoke={(nextAction) => void controller.runAskAction(nextAction)} />)}
          </div>
        </div>
      ) : null}
      {finalAnswer.citations.length > 0 ? (
        <div className="mt-8">
          <div className="mb-3 text-[13px] font-medium uppercase tracking-[0.04em] text-[#87857C]">Sources</div>
          <div className="space-y-2"><AskCitationList citations={finalAnswer.citations} /></div>
        </div>
      ) : null}
    </div>
  );
}
