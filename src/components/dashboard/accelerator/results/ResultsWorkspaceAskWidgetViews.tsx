"use client";

import type { CSSProperties } from "react";
import { Sparkles } from "lucide-react";
import { MagicProcessingPanel, StreamingText } from "@/components/accelerator/loading";
import { AskActionChip } from "@/components/dashboard/accelerator/ask/AskActionChip";
import { AskAnswerBlocks } from "@/components/dashboard/accelerator/ask/AskAnswerBlocks";
import { AskCitationList } from "@/components/dashboard/accelerator/ask/AskCitationList";
import { AskDesktopArtifact } from "@/components/dashboard/accelerator/ask/AskDesktopArtifact";
import { AskDesktopTracePanel } from "@/components/dashboard/accelerator/ask/AskDesktopTracePanel";
import type { LiveAskRun } from "@/components/dashboard/accelerator/ask/ask-shared";
import {
  confidenceCopy,
  readAgentTraceStep,
  specialistCopy,
  statusTone,
} from "@/components/dashboard/accelerator/ask/ask-view-utils";
import type { AskAction, AskAnswerPayload, AskCitationRef } from "@/lib/accelerator/ask";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { AskTraceItem } from "./ResultsWorkspaceAskWidgetTypes";

export function InlineAskLiveView({
  isSubmitting,
  liveMagicSteps,
  liveRun,
  stepsCollapsed,
  traceItems,
  onToggleTrace,
}: {
  isSubmitting: boolean;
  liveMagicSteps: readonly {
    id: string;
    label: string;
    meta?: string | null;
    status: "active" | "done" | "pending";
  }[];
  liveRun: LiveAskRun;
  stepsCollapsed: boolean;
  traceItems: readonly AskTraceItem[];
  onToggleTrace: () => void;
}) {
  return (
    <div>
      <div className="text-[15px] font-semibold tracking-[-0.02em] text-[#1B1B18]">
        {liveRun.questionText}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-[#87857C]">
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-ai-highlight-border)] bg-[var(--color-ai-highlight-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-ai-highlight-accent)]">
          <Sparkles className="h-3 w-3" strokeWidth={1.8} />
          Live run
        </span>
        <span>·</span>
        <span>Grounded in the current operator snapshot</span>
      </div>
      <AskDesktopTracePanel
        collapsed={stepsCollapsed}
        items={traceItems}
        onToggle={onToggleTrace}
        title="Live trace"
      />
      {liveRun.blocks.length === 0 ? (
        <div className="mt-4 overflow-hidden rounded-[12px] border border-[rgba(27,27,24,0.08)] bg-white">
          <MagicProcessingPanel
            className="min-h-[220px]"
            description="Ask is reviewing the latest operator snapshot, checking bounded evidence, and composing a grounded response."
            steps={liveMagicSteps}
            title="Drafting your Ask answer"
          />
        </div>
      ) : (
        <div className="mt-4">
          <StreamingText blocks={liveRun.blocks} label="Live answer" streaming={isSubmitting} />
        </div>
      )}
    </div>
  );
}

export function InlineAskFinalView({
  activeAnswer,
  citationLookupById,
  citationNumberById,
  displayQuestion,
  invokingActionId,
  stepsCollapsed,
  traceItems,
  onRunAction,
  onToggleTrace,
}: {
  activeAnswer: AskAnswerPayload;
  citationLookupById: ReadonlyMap<string, AskCitationRef>;
  citationNumberById: ReadonlyMap<string, number>;
  displayQuestion: string | null;
  invokingActionId: string | null;
  stepsCollapsed: boolean;
  traceItems: readonly AskTraceItem[];
  onRunAction: (action: AskAction) => void;
  onToggleTrace: () => void;
}) {
  return (
    <div>
      <div className="text-[15px] font-semibold tracking-[-0.02em] text-[#1B1B18]">
        {displayQuestion ?? activeAnswer.title}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-[#87857C]">
        <span className={statusTone(activeAnswer.status)}>{activeAnswer.freshness.label}</span>
        <span>·</span>
        <span>{confidenceCopy(activeAnswer.confidence.label)}</span>
        <span>·</span>
        <span>{activeAnswer.scopeSummary}</span>
      </div>
      {traceItems.length > 0 ? (
        <AskDesktopTracePanel
          collapsed={stepsCollapsed}
          items={traceItems}
          onToggle={onToggleTrace}
          routingReason={activeAnswer.agentTrace?.routingReason ?? null}
          title="Execution trace"
        />
      ) : null}

      <div className="mt-4 space-y-3">
        <AskAnswerBlocks
          blocks={activeAnswer.blocks}
          citationLookup={citationLookupById}
          citationNumbers={citationNumberById}
          headingClassName="mb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]"
          paragraphClassName="text-[13px] leading-[1.65] text-[#1B1B18]"
          pillClassName="ml-1 inline-flex h-[18px] items-center rounded-[4px] bg-[var(--color-ai-highlight-soft)] px-1.5 text-[11px] font-medium text-[var(--color-ai-highlight-accent)]"
        />
      </div>

      {activeAnswer.artifacts.length > 0 ? (
        <div className="mt-4 space-y-3">
          {activeAnswer.artifacts.map((artifact, index) => (
            <AskDesktopArtifact key={`${artifact.kind}:${index}`} artifact={artifact} />
          ))}
        </div>
      ) : null}

      {activeAnswer.actions.length > 0 ? (
        <div className="mt-4">
          <div
            className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]"
            style={T.monoLabel as CSSProperties}
          >
            Take action
          </div>
          <div className="flex flex-wrap gap-2">
            {activeAnswer.actions.map((action) => (
              <AskActionChip
                key={action.id}
                action={action}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] transition disabled:cursor-not-allowed disabled:opacity-55 ${
                  action.tone === "primary"
                    ? "border border-[#1B1B18] bg-[#1B1B18] text-white"
                    : "border border-[rgba(27,27,24,0.18)] bg-transparent text-[#46443E] hover:bg-white"
                }`}
                invokingActionId={invokingActionId}
                onInvoke={onRunAction}
              />
            ))}
          </div>
        </div>
      ) : null}

      {activeAnswer.citations.length > 0 ? (
        <div className="mt-4 space-y-2">
          <div
            className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]"
            style={T.monoLabel as CSSProperties}
          >
            Sources
          </div>
          <AskCitationList citations={activeAnswer.citations} />
        </div>
      ) : null}
    </div>
  );
}

export function buildTraceItems(activeAnswer: AskAnswerPayload | null) {
  if (!activeAnswer) return [];
  return (activeAnswer.agentTrace?.steps ?? activeAnswer.executionSteps).map((step) => {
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
}

export function buildLiveTraceItems(liveRun: LiveAskRun | null) {
  if (!liveRun) return [];
  return liveRun.steps.map((step) => ({
    countLabel: step.countLabel ?? null,
    detail: step.detail ?? null,
    label: step.label,
    leadingBadge: step.specialist ? specialistCopy(step.specialist) : null,
    statusClassName: step.status === "done"
      ? "text-[#46443E]"
      : step.status === "active"
        ? "text-[#1B1B18]"
        : "text-[#87857C]",
    toolName: step.toolName ?? null,
  }));
}
