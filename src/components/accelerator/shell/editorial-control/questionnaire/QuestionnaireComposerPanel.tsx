import { ArrowLeft, Check, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PortfolioFounderRequest } from "@/lib/accelerator/portfolio";
import type { QuestionnaireReceipt } from "../types";
import {
  formatQuestionnaireSubmissionDate,
  formatRequestDate,
  isDocumentRequestQuestionnaire,
} from "../utils";
import { QuestionnaireComposerBlockField } from "./QuestionnaireComposerBlockField";

type Props = {
  aiPending: boolean;
  canSubmitQuestionnaire: boolean;
  founderLabel: string;
  onBackToInbox: () => void;
  onBackToRequestsAfterReceipt: () => void;
  onOpenSubmissionLog: () => void;
  onSubmit: () => void;
  onUpdateQuestionnaireAnswer: (questionId: string, value: unknown) => void;
  questionnaireAnswers: Record<string, unknown>;
  questionnaireReceipt: QuestionnaireReceipt | null;
  questionnaireSaveState: "saved" | "saving";
  selectedQuestionnaire: NonNullable<PortfolioFounderRequest["questionnaire"]>;
  selectedQuestionnaireAnsweredCount: number;
  selectedQuestionnaireProgressPercent: number;
  selectedQuestionnaireRequiredRemaining: number;
  selectedQuestionnaireTotalCount: number;
  selectedRequest: PortfolioFounderRequest | null;
};

function QuestionnaireReceiptView(props: {
  founderLabel: string;
  isDocumentRequest: boolean;
  onBackToRequestsAfterReceipt: () => void;
  onOpenSubmissionLog: () => void;
  questionnaireReceipt: QuestionnaireReceipt;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
      <div className="mb-[18px] grid h-14 w-14 place-items-center rounded-full bg-[#E5F1EA] text-[#1F7A4D]">
        <Check size={26} strokeWidth={2.4} />
      </div>
      <h2 className="m-0 mb-2 font-['Source_Serif_4',Georgia,serif] text-[24px] font-medium tracking-[-0.012em] text-[#1B1B18]">
        {props.isDocumentRequest ? "Document received." : "Thanks — your check-in is in."}
      </h2>
      <p className="m-0 mb-[22px] max-w-[360px] text-[13.5px] leading-[1.55] text-[#46443E]">
        {props.isDocumentRequest
          ? "The BFN team has been notified. Your latest upload is saved in the portal documents workspace, and you can replace it anytime before the request closes."
          : "The BFN team has been notified. Your latest answers are now the current saved version. You can edit and re-submit anytime before the next quarterly cycle."}
      </p>

      <div className="mb-[22px] w-full max-w-[420px] rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-[14px] text-left">
        <div className="mb-2 flex items-center justify-between text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
          <span>Submission receipt</span>
          <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#87857C]">{props.questionnaireReceipt.responseId}</span>
        </div>
        <div className="flex items-baseline justify-between border-b border-[rgba(27,27,24,0.08)] py-[5px] text-[12.5px]">
          <span className="text-[#87857C]">{props.isDocumentRequest ? "Document request" : "Questionnaire"}</span>
          <span className="font-medium text-[#1B1B18]">{props.questionnaireReceipt.requestTitle}</span>
        </div>
        <div className="flex items-baseline justify-between border-b border-[rgba(27,27,24,0.08)] py-[5px] text-[12.5px]">
          <span className="text-[#87857C]">Submitted by</span>
          <span className="font-medium text-[#1B1B18]">{props.founderLabel}</span>
        </div>
        <div className="flex items-baseline justify-between border-b border-[rgba(27,27,24,0.08)] py-[5px] text-[12.5px]">
          <span className="text-[#87857C]">Submitted at</span>
          <span className="font-medium text-[#1B1B18]">{formatQuestionnaireSubmissionDate(props.questionnaireReceipt.submittedAt)}</span>
        </div>
        <div className="flex items-baseline justify-between py-[5px] text-[12.5px]">
          <span className="text-[#87857C]">Blocks answered</span>
          <span className="font-medium text-[#1B1B18]">{props.questionnaireReceipt.answeredCount} of {props.questionnaireReceipt.totalCount}</span>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={props.onOpenSubmissionLog}
          className="inline-flex h-[30px] items-center gap-1.5 rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 text-[13px] font-[450] text-[#46443E] shadow-[0_1px_0_rgba(27,27,24,0.02)] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
        >
          <FileText size={14} strokeWidth={1.6} />
          <span>View in submission log</span>
        </button>
        <button
          type="button"
          onClick={props.onBackToRequestsAfterReceipt}
          className="inline-flex h-[30px] items-center rounded-[6px] bg-[#1B1B18] px-3 text-[13px] font-[450] text-white transition hover:bg-black"
        >
          Back to inbox
        </button>
      </div>
    </div>
  );
}

export function QuestionnaireComposerPanel(props: Props) {
  const isDocumentRequest = isDocumentRequestQuestionnaire(props.selectedQuestionnaire);

  return (
    <div className="fixed inset-0 z-[160] flex flex-col overflow-hidden bg-[#FBFBFA]">
      <div className="relative h-[1.5px] bg-[#F6F5F2]">
        <div
          className={cn(
            "h-full rounded-r-full bg-[#5B3FCC] transition-[width,background-color] duration-300",
            props.selectedQuestionnaireProgressPercent === 100 && "bg-[#1F7A4D]",
          )}
          style={{ width: `${props.selectedQuestionnaireProgressPercent}%` }}
        />
      </div>

      <div className="relative flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-6 py-[14px]">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={props.onBackToInbox}
            className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border border-[rgba(27,27,24,0.14)] bg-white text-[#87857C] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
            aria-label="Back to inbox"
          >
            <ArrowLeft size={14} strokeWidth={1.8} />
          </button>
          <div className="flex min-w-0 flex-col">
            <div className="mb-px inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              <FileText size={11} strokeWidth={1.8} className="text-[#5B3FCC]" />
              <span>{isDocumentRequest ? "Document request" : "Questionnaire"}</span>
            </div>
            <div className="max-w-[480px] truncate text-[13px] font-medium text-[#1B1B18]">
              {props.selectedRequest?.title ?? props.selectedQuestionnaire.title ?? "Questionnaire"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-[10px]">
          <span className={cn(
            "inline-flex items-center gap-1.5 pr-1 text-[11.5px]",
            props.questionnaireSaveState === "saving" ? "text-[#5B3FCC]" : "text-[#87857C]",
          )}>
            <span className={cn(
              "h-[5px] w-[5px] rounded-full",
              props.questionnaireSaveState === "saving" ? "bg-[#5B3FCC]" : "bg-[#1F7A4D]",
            )} />
            <span>{props.questionnaireSaveState === "saving" ? "Saving…" : "Saved as draft"}</span>
          </span>
          <button
            type="button"
            onClick={props.onBackToInbox}
            className="inline-flex h-[30px] items-center rounded-[6px] px-3 text-[13px] font-[450] text-[#46443E] transition hover:bg-[#F1F0EC]"
          >
            Save &amp; close
          </button>
        </div>
      </div>

      <div className="flex flex-1 justify-center overflow-y-auto">
        {props.questionnaireReceipt ? (
          <QuestionnaireReceiptView
            founderLabel={props.founderLabel}
            onBackToRequestsAfterReceipt={props.onBackToRequestsAfterReceipt}
            onOpenSubmissionLog={props.onOpenSubmissionLog}
            questionnaireReceipt={props.questionnaireReceipt}
            isDocumentRequest={isDocumentRequest}
          />
        ) : (
          <div className="w-full max-w-[720px] px-8 pb-[60px] pt-9">
            <div className="mb-7 border-b border-[rgba(27,27,24,0.08)] pb-[22px]">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
              <FileText size={11} strokeWidth={1.6} />
              <span>{isDocumentRequest ? "BFN · document request" : "BFN · founder questionnaire"}</span>
            </div>
            <h1 className="m-0 font-['Source_Serif_4',Georgia,serif] text-[30px] font-medium leading-[1.2] tracking-[-0.014em] text-[#1B1B18]">
              {props.selectedQuestionnaire.title ?? props.selectedRequest?.title ?? "Founder questionnaire"}
              </h1>
              {props.selectedQuestionnaire.description ? (
                <p className="m-0 mb-4 mt-2 text-[14px] leading-[1.6] text-[#46443E]">{props.selectedQuestionnaire.description}</p>
              ) : null}
              <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#87857C]">
                <span className="inline-flex items-center gap-[5px]"><b className="font-medium text-[#46443E]">{props.selectedQuestionnaireTotalCount}</b> blocks</span>
                <span className="text-[#B6B3A8]">·</span>
                <span className="inline-flex items-center gap-[5px]">Estimated <b className="font-medium text-[#46443E]">{Math.max(1, Math.ceil(props.selectedQuestionnaireTotalCount * 1.2))} min</b></span>
                {props.selectedRequest?.dueAt ? (
                  <>
                    <span className="text-[#B6B3A8]">·</span>
                    <span className="inline-flex items-center gap-[5px]">Due <b className="font-medium text-[#46443E]">{formatRequestDate(props.selectedRequest.dueAt)}</b></span>
                  </>
                ) : null}
              </div>
            </div>

            {props.selectedQuestionnaire.sections.map((section) => (
              <section key={section.id} className="mb-8">
                <div className="mb-4">
                  <h2 className="m-0 text-[18px] font-semibold tracking-[-0.02em] text-[#1B1B18]">{section.title}</h2>
                  {section.description ? (
                    <p className="m-0 mt-1 text-[13px] leading-[1.6] text-[#6E6A64]">{section.description}</p>
                  ) : null}
                </div>
                <div>
                  {section.blocks.map((block) => (
                    <QuestionnaireComposerBlockField
                      key={block.id}
                      block={block}
                      requestContext={block.kind === "upload"
                        ? {
                            requestId: props.selectedRequest?.id ?? null,
                            requestTitle: props.selectedRequest?.title ?? props.selectedQuestionnaire.title ?? null,
                            questionnaireId: props.selectedQuestionnaire.id,
                            blockId: block.id,
                            blockLabel: block.label,
                            blockHelpText: block.helpText,
                          }
                        : null}
                      value={props.questionnaireAnswers[block.id]}
                      onAnswerChange={props.onUpdateQuestionnaireAnswer}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {!props.questionnaireReceipt ? (
        <div className="flex shrink-0 items-center gap-3 border-t border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-6 py-[14px]">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="whitespace-nowrap text-[12px] tabular-nums text-[#46443E]">
                <b className="font-medium text-[#1B1B18]">{props.selectedQuestionnaireAnsweredCount}</b> of <b className="font-medium text-[#1B1B18]">{props.selectedQuestionnaireTotalCount}</b> answered
              </span>
              <span className="h-1 w-[100px] overflow-hidden rounded-full bg-[#F6F5F2]">
                <span
                  className={cn(
                    "block h-full rounded-full bg-[#5B3FCC] transition-[width,background-color] duration-300",
                    props.selectedQuestionnaireProgressPercent === 100 && "bg-[#1F7A4D]",
                  )}
                  style={{ width: `${props.selectedQuestionnaireProgressPercent}%` }}
                />
              </span>
            </div>
            <span className={cn(
              "ml-2 text-[11.5px]",
              props.selectedQuestionnaireRequiredRemaining === 0 ? "text-[#1F7A4D]" : "text-[#87857C]",
            )}>
              {props.selectedQuestionnaireRequiredRemaining === 0
                ? "All required answered"
                : `${props.selectedQuestionnaireRequiredRemaining} required remaining`}
            </span>
          </div>
          <button
            type="button"
            onClick={props.onSubmit}
            disabled={!props.canSubmitQuestionnaire || props.aiPending}
            className="inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full bg-[#1B1B18] px-[18px] text-[13px] font-medium text-white transition hover:-translate-y-px hover:bg-black disabled:cursor-not-allowed disabled:bg-[#F6F5F2] disabled:text-[#B6B3A8]"
          >
            <Check size={12} strokeWidth={2} />
            <span>{props.aiPending ? "Working…" : isDocumentRequest ? "Send document" : "Submit"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
