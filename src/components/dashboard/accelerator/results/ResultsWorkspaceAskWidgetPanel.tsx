"use client";

import type { CSSProperties, ReactNode, RefObject } from "react";
import { ArrowLeft, ArrowUpRight, Check, Send, Sparkles, X } from "lucide-react";
import type { LiveAskRun } from "@/components/dashboard/accelerator/ask/ask-shared";
import type { AskAction, AskAnswerPayload, AskCitationRef } from "@/lib/accelerator/ask";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type { AskTraceItem, LiveMagicStep } from "./ResultsWorkspaceAskWidgetTypes";
import {
  InlineAskFinalView,
  InlineAskLiveView,
} from "./ResultsWorkspaceAskWidgetViews";

export function ResultsWorkspaceAskWidgetPanel({
  activeAnswer,
  askHref,
  citationLookupById,
  citationNumberById,
  displayQuestion,
  errorMessage,
  exportControl,
  finalTraceItems,
  founderCount,
  inputRef,
  invokingActionId,
  isSubmitting,
  liveMagicSteps,
  liveRun,
  liveTraceItems,
  open,
  questionText,
  railCollapsed,
  stepsCollapsed,
  submissionCount,
  suggestedPrompts,
  onBackToChats,
  onExpand,
  onOpenChange,
  onQuestionTextChange,
  onRunAction,
  onSubmit,
  onToggleTrace,
}: {
  activeAnswer: AskAnswerPayload | null;
  askHref: string | null;
  citationLookupById: ReadonlyMap<string, AskCitationRef>;
  citationNumberById: ReadonlyMap<string, number>;
  displayQuestion: string | null;
  errorMessage: string | null;
  exportControl?: ReactNode;
  finalTraceItems: readonly AskTraceItem[];
  founderCount: number;
  inputRef: RefObject<HTMLInputElement | null>;
  invokingActionId: string | null;
  isSubmitting: boolean;
  liveMagicSteps: readonly LiveMagicStep[];
  liveRun: LiveAskRun | null;
  liveTraceItems: readonly AskTraceItem[];
  open: boolean;
  questionText: string;
  railCollapsed: boolean;
  stepsCollapsed: boolean;
  submissionCount: number;
  suggestedPrompts: readonly string[];
  onBackToChats: () => void;
  onExpand: () => void;
  onOpenChange: (open: boolean) => void;
  onQuestionTextChange: (value: string) => void;
  onRunAction: (action: AskAction) => void;
  onSubmit: () => void;
  onToggleTrace: () => void;
}) {
  const showingAskDetail = Boolean(liveRun || activeAnswer);

  return (
    <div className="fixed bottom-5 z-30" style={{ right: railCollapsed ? 24 : 360 }}>
      <div className="flex items-end justify-end gap-3">
        {!open && exportControl ? <div className="shrink-0">{exportControl}</div> : null}

        {!open ? (
          <button
            type="button"
            onClick={() => onOpenChange(true)}
            className="inline-flex h-[38px] items-center gap-[8px] rounded-full border border-[#1B1B18] bg-[#1B1B18] px-[15px] text-[12.5px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_4px_14px_rgba(27,27,24,0.18)] transition hover:-translate-y-[1px]"
          >
            <Sparkles className="h-3 w-3 text-[#B8A4F0]" strokeWidth={1.8} />
            Ask
            <span
              className="inline-flex h-[16px] items-center rounded-[4px] bg-white/10 px-[5px] text-[10px] text-white/75"
              style={T.monoLabel as CSSProperties}
            >
              ⌘K
            </span>
          </button>
        ) : (
          <div className="flex max-h-[min(72vh,680px)] w-[min(460px,calc(100vw-32px))] flex-col overflow-hidden rounded-[14px] border border-[rgba(27,27,24,0.10)] bg-white shadow-[0_1px_2px_rgba(27,27,24,0.04),0_6px_16px_rgba(27,27,24,0.06),0_24px_48px_rgba(27,27,24,0.09)]">
            <AskPanelHeader
              askHref={askHref}
              founderCount={founderCount}
              showingAskDetail={showingAskDetail}
              submissionCount={submissionCount}
              onBackToChats={onBackToChats}
              onClose={() => onOpenChange(false)}
              onExpand={onExpand}
            />
            <AskPanelBody
              activeAnswer={activeAnswer}
              citationLookupById={citationLookupById}
              citationNumberById={citationNumberById}
              displayQuestion={displayQuestion}
              errorMessage={errorMessage}
              finalTraceItems={finalTraceItems}
              invokingActionId={invokingActionId}
              isSubmitting={isSubmitting}
              liveMagicSteps={liveMagicSteps}
              liveRun={liveRun}
              liveTraceItems={liveTraceItems}
              stepsCollapsed={stepsCollapsed}
              suggestedPrompts={suggestedPrompts}
              onQuestionTextChange={onQuestionTextChange}
              onRunAction={onRunAction}
              onToggleTrace={onToggleTrace}
            />
            <AskPanelInput
              activeAnswer={activeAnswer}
              inputRef={inputRef}
              isSubmitting={isSubmitting}
              liveRun={liveRun}
              questionText={questionText}
              onQuestionTextChange={onQuestionTextChange}
              onSubmit={onSubmit}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function ResultsWorkspaceAskToast({ message }: { message: string }) {
  return (
    <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-[7px] bg-[#1B1B18] px-[14px] py-[9px] text-[12.5px] font-medium text-white shadow-[0_4px_16px_rgba(27,27,24,0.24)]">
      <Check className="h-3 w-3 text-[#6FE0A6]" strokeWidth={2.4} />
      {message}
    </div>
  );
}

function AskPanelHeader({
  askHref,
  founderCount,
  showingAskDetail,
  submissionCount,
  onBackToChats,
  onClose,
  onExpand,
}: {
  askHref: string | null;
  founderCount: number;
  showingAskDetail: boolean;
  submissionCount: number;
  onBackToChats: () => void;
  onClose: () => void;
  onExpand: () => void;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.06)] px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        {showingAskDetail ? (
          <button
            type="button"
            aria-label="Back to chats"
            title="Back to chats"
            onClick={onBackToChats}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-[6px] text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.9} />
          </button>
        ) : null}
        <div className="grid h-[22px] w-[22px] place-items-center text-[#5B3FCC]">
          <Sparkles className="h-[15px] w-[15px]" strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold text-[#1B1B18]">Ask Pathwai</div>
          <div className="mt-[1px] truncate text-[10.5px] text-[#87857C]" style={T.monoLabel as CSSProperties}>
            {founderCount} founders · {submissionCount} forms · operator surface live
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        {askHref ? (
          <button
            type="button"
            onClick={onExpand}
            className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[rgba(27,27,24,0.12)] px-2.5 text-[11.5px] font-medium text-[#46443E] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
          >
            Expand
            <ArrowUpRight className="h-3 w-3" strokeWidth={1.8} />
          </button>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className="grid h-6 w-6 place-items-center rounded-[5px] text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
        >
          <X className="h-3 w-3" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}

function AskPanelBody({
  activeAnswer,
  citationLookupById,
  citationNumberById,
  displayQuestion,
  errorMessage,
  finalTraceItems,
  invokingActionId,
  isSubmitting,
  liveMagicSteps,
  liveRun,
  liveTraceItems,
  stepsCollapsed,
  suggestedPrompts,
  onQuestionTextChange,
  onRunAction,
  onToggleTrace,
}: {
  activeAnswer: AskAnswerPayload | null;
  citationLookupById: ReadonlyMap<string, AskCitationRef>;
  citationNumberById: ReadonlyMap<string, number>;
  displayQuestion: string | null;
  errorMessage: string | null;
  finalTraceItems: readonly AskTraceItem[];
  invokingActionId: string | null;
  isSubmitting: boolean;
  liveMagicSteps: readonly LiveMagicStep[];
  liveRun: LiveAskRun | null;
  liveTraceItems: readonly AskTraceItem[];
  stepsCollapsed: boolean;
  suggestedPrompts: readonly string[];
  onQuestionTextChange: (value: string) => void;
  onRunAction: (action: AskAction) => void;
  onToggleTrace: () => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
      {errorMessage ? (
        <div className="mb-3 rounded-[10px] border border-[rgba(176,115,0,0.24)] bg-[#FBF3DF] px-3 py-2 text-[12.5px] leading-5 text-[#7A5A00]">
          {errorMessage}
        </div>
      ) : null}

      {liveRun ? (
        <InlineAskLiveView
          isSubmitting={isSubmitting}
          liveMagicSteps={liveMagicSteps}
          liveRun={liveRun}
          stepsCollapsed={stepsCollapsed}
          traceItems={liveTraceItems}
          onToggleTrace={onToggleTrace}
        />
      ) : activeAnswer ? (
        <InlineAskFinalView
          activeAnswer={activeAnswer}
          citationLookupById={citationLookupById}
          citationNumberById={citationNumberById}
          displayQuestion={displayQuestion}
          invokingActionId={invokingActionId}
          stepsCollapsed={stepsCollapsed}
          traceItems={finalTraceItems}
          onRunAction={onRunAction}
          onToggleTrace={onToggleTrace}
        />
      ) : (
        <div>
          <div className="mb-3 text-[12.5px] leading-[1.55] text-[#87857C]">
            Ask about founders, forms, cohorts, or recent operator activity. Answers stay grounded in the current operator snapshot.
          </div>
          <div className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]" style={T.monoLabel as CSSProperties}>
            Suggested
          </div>
          {suggestedPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onQuestionTextChange(prompt)}
              className="block w-full border-b border-[rgba(27,27,24,0.06)] py-[10px] text-left text-[13px] text-[#1B1B18] transition hover:pl-1 hover:opacity-60 last:border-b-0"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AskPanelInput({
  activeAnswer,
  inputRef,
  isSubmitting,
  liveRun,
  questionText,
  onQuestionTextChange,
  onSubmit,
}: {
  activeAnswer: AskAnswerPayload | null;
  inputRef: RefObject<HTMLInputElement | null>;
  isSubmitting: boolean;
  liveRun: LiveAskRun | null;
  questionText: string;
  onQuestionTextChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="border-t border-[rgba(27,27,24,0.06)] px-4 py-3">
      <input
        ref={inputRef}
        className="block w-full min-w-0 border-0 bg-transparent text-[13px] text-[#1B1B18] outline-none placeholder:text-[#87857C]"
        onChange={(event) => onQuestionTextChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && questionText.trim() && !isSubmitting) {
            onSubmit();
          }
        }}
        placeholder={liveRun ? "Ask a follow-up once this answer finishes..." : activeAnswer ? "Ask a follow-up about this answer..." : "Ask about any founder, form, or activity..."}
        value={questionText}
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          disabled={!questionText.trim() || isSubmitting}
          onClick={onSubmit}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-[6px] bg-[#5B3FCC] text-white transition disabled:cursor-not-allowed disabled:bg-[#D5D3CB]"
        >
          <Send className="h-3 w-3" strokeWidth={2} />
        </button>
        <div className="min-w-0 text-[11.5px] text-[#87857C]">
          {liveRun ? "Ask stays in this floating bar unless you expand." : "Answers stay in this floating bar unless you expand."}
        </div>
      </div>
    </div>
  );
}
