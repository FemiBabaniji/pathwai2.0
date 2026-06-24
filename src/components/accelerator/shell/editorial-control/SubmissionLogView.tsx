import { ArrowLeft, Check, ChevronRight, Download, Sparkles } from "lucide-react";
import type { FounderQuestionnaireSubmissionLogEntry, PortfolioFounderRequest } from "@/lib/accelerator/portfolio";
import { cn } from "@/lib/utils";
import type { QuestionnaireDraftLogEntry, SubmissionLogFilter } from "./types";
import { formatQuestionnaireSubmissionDate } from "./utils";

type Props = {
  expandedSubmissionIds: readonly string[];
  filteredQuestionnaireSubmissionLog: readonly FounderQuestionnaireSubmissionLogEntry[];
  founderLabel: string;
  logFilter: SubmissionLogFilter;
  onBack: () => void;
  onContinueDraft: (request: PortfolioFounderRequest) => void;
  onSetLogFilter: (filter: SubmissionLogFilter) => void;
  onToggleExpandedSubmissionId: (entryId: string) => void;
  questionnaireDraftLogEntries: readonly QuestionnaireDraftLogEntry[];
  questionnaireSubmissionLog: readonly FounderQuestionnaireSubmissionLogEntry[];
  requestInbox: readonly PortfolioFounderRequest[];
};

export function SubmissionLogView(props: Props) {
  return (
    <div className="fixed inset-0 z-[170] flex flex-col bg-[#FBFBFA]">
      <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-6 py-[14px]">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={props.onBack}
            className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border border-[rgba(27,27,24,0.14)] bg-white text-[#87857C] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
            aria-label="Back"
          >
            <ArrowLeft size={14} strokeWidth={1.8} />
          </button>
          <div className="flex min-w-0 flex-col">
            <div className="mb-px inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              <Sparkles size={11} strokeWidth={1.8} className="text-[#5B3FCC]" />
              <span>Submission log</span>
            </div>
            <div className="truncate text-[13px] font-medium text-[#1B1B18]">
              {props.founderLabel} · all submissions
            </div>
          </div>
        </div>
        <button
          type="button"
          className="inline-flex h-[30px] items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-[450] text-[#46443E] transition hover:bg-[#F1F0EC]"
        >
          <Download size={14} strokeWidth={1.6} />
          <span>Export</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-8 pb-[60px] pt-7">
        <div className="mx-auto max-w-[800px]">
          <h1 className="m-0 mb-[6px] font-['Source_Serif_4',Georgia,serif] text-[24px] font-medium tracking-[-0.014em] text-[#1B1B18]">
            Submission log
          </h1>
          <p className="m-0 mb-6 text-[13.5px] leading-[1.6] text-[#87857C]">
            All questionnaire submissions for this founder profile, with answers archived for operator review.
          </p>

          <div className="mb-4 flex gap-[14px] border-b border-[rgba(27,27,24,0.08)]">
            <button
              type="button"
              onClick={() => props.onSetLogFilter("all")}
              className={cn(
                "mb-[-0.5px] inline-flex items-center gap-[5px] border-b-[1.5px] border-transparent bg-transparent py-[6px] text-[13px] font-[450] text-[#87857C] hover:text-[#1B1B18]",
                props.logFilter === "all" && "border-[#1B1B18] font-medium text-[#1B1B18]",
              )}
            >
              <span>All</span>
              <span className="text-[11px] tabular-nums text-[#B6B3A8]">{props.questionnaireSubmissionLog.length}</span>
            </button>
            <button
              type="button"
              onClick={() => props.onSetLogFilter("quarter")}
              className={cn(
                "mb-[-0.5px] inline-flex items-center gap-[5px] border-b-[1.5px] border-transparent bg-transparent py-[6px] text-[13px] font-[450] text-[#87857C] hover:text-[#1B1B18]",
                props.logFilter === "quarter" && "border-[#1B1B18] font-medium text-[#1B1B18]",
              )}
            >
              <span>This quarter</span>
              <span className="text-[11px] tabular-nums text-[#B6B3A8]">
                {props.questionnaireSubmissionLog.filter((entry) => entry.isCurrentQuarter).length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => props.onSetLogFilter("drafts")}
              className={cn(
                "mb-[-0.5px] inline-flex items-center gap-[5px] border-b-[1.5px] border-transparent bg-transparent py-[6px] text-[13px] font-[450] text-[#87857C] hover:text-[#1B1B18]",
                props.logFilter === "drafts" && "border-[#1B1B18] font-medium text-[#1B1B18]",
              )}
            >
              <span>Drafts</span>
              <span className="text-[11px] tabular-nums text-[#B6B3A8]">{props.questionnaireDraftLogEntries.length}</span>
            </button>
          </div>

          {props.logFilter === "drafts" ? (
            props.questionnaireDraftLogEntries.length > 0 ? (
              props.questionnaireDraftLogEntries.map((entry) => (
                <div key={entry.id} className="mb-2 rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-[14px]">
                  <div className="grid grid-cols-[1fr_auto] items-start gap-[10px]">
                    <div>
                      <div className="mb-0.5 text-[14px] font-medium leading-[1.3] text-[#1B1B18]">
                        {entry.requestTitle}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#87857C]">
                        <span><b className="font-medium text-[#46443E]">Draft</b></span>
                        <span className="text-[#B6B3A8]">·</span>
                        <span>Last saved {formatQuestionnaireSubmissionDate(entry.updatedAt)}</span>
                        <span className="text-[#B6B3A8]">·</span>
                        <span>{entry.answeredCount} of {entry.totalCount} answered</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const request = props.requestInbox.find((candidate) => candidate.id === entry.id.replace(/^draft:/, ""));
                        if (request) {
                          props.onContinueDraft(request);
                        }
                      }}
                      className="inline-flex h-6 items-center rounded-full border border-[rgba(27,27,24,0.14)] bg-white px-[10px] text-[11.5px] text-[#46443E] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                    >
                      Continue
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[8px] border border-dashed border-[rgba(27,27,24,0.14)] bg-white px-4 py-4 text-[13px] leading-6 text-[#87857C]">
                No drafts saved in this session yet.
              </div>
            )
          ) : props.filteredQuestionnaireSubmissionLog.length > 0 ? (
            props.filteredQuestionnaireSubmissionLog.map((entry) => {
              const expanded = props.expandedSubmissionIds.includes(entry.id);
              return (
                <div
                  key={entry.id}
                  className={cn(
                    "mb-2 rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-[14px]",
                    expanded && "expanded",
                  )}
                >
                  <div className="grid grid-cols-[1fr_auto_auto] items-start gap-[10px]">
                    <div>
                      <div className="mb-0.5 text-[14px] font-medium leading-[1.3] text-[#1B1B18]">
                        {entry.requestTitle}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#87857C]">
                        <span><b className="font-medium text-[#46443E]">{entry.submittedByLabel}</b></span>
                        <span className="text-[#B6B3A8]">·</span>
                        <span>{formatQuestionnaireSubmissionDate(entry.submittedAt)}</span>
                        <span className="text-[#B6B3A8]">·</span>
                        <span className="font-mono text-[10.5px]">{entry.id}</span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(31,122,77,0.2)] bg-[#E5F1EA] px-[7px] py-[1px] text-[10.5px] font-medium text-[#1F7A4D]">
                      <Check size={9} strokeWidth={2.4} />
                      <span>Submitted</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => props.onToggleExpandedSubmissionId(entry.id)}
                      className="inline-flex h-6 items-center gap-1 rounded-full border border-[rgba(27,27,24,0.14)] bg-transparent px-[10px] text-[11.5px] text-[#46443E] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                    >
                      <ChevronRight
                        size={10}
                        strokeWidth={1.8}
                        className={cn("transition-transform", expanded && "rotate-90")}
                      />
                      <span>{expanded ? "Hide answers" : "View answers"}</span>
                    </button>
                  </div>

                  {expanded ? (
                    <div className="mt-[10px] border-t border-[rgba(27,27,24,0.08)] pt-3">
                      {entry.answers.map((answer, index) => (
                        <div
                          key={`${entry.id}:${answer.questionId ?? index}`}
                          className={cn(
                            "border-b border-[rgba(27,27,24,0.08)] py-[10px]",
                            index === entry.answers.length - 1 && "border-b-0",
                          )}
                        >
                          <p className="m-0 mb-1 text-[11.5px] font-medium text-[#87857C]">
                            {answer.questionLabel}
                          </p>
                          <p className={cn(
                            "m-0 whitespace-pre-line text-[13.5px] leading-[1.55] text-[#1B1B18]",
                            answer.answerLabel === "(no answer)" && "italic text-[#B6B3A8]",
                          )}>
                            {answer.answerLabel}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })
          ) : (
            <div className="rounded-[8px] border border-dashed border-[rgba(27,27,24,0.14)] bg-white px-4 py-4 text-[13px] leading-6 text-[#87857C]">
              No questionnaire submissions yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
